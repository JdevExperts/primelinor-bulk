#!/usr/bin/env bash
#
# Deploys PrimeLinor Bulk. Run it ON THE SERVER, from the project folder:
#
#   ./deployment.sh             backend + frontend (normal use)
#   ./deployment.sh backend     backend only
#   ./deployment.sh frontend    frontend only
#   ./deployment.sh check       check the live site, change nothing
#   ./deployment.sh rollback    go back to the version before the last deploy
#
# The frontend is built before anything live is touched, so a failed build
# changes nothing. It never edits Nginx, and never restores the database.
#
# Defaults can be overridden, e.g.  WEB_ROOT=/srv/site ./deployment.sh

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEB_ROOT="${WEB_ROOT:-/var/www/primelinorbulk}"
PM2_APP="${PM2_APP:-primelinorbulk-api}"
SITE_URL="${SITE_URL:-https://primelinorbulk.com}"
API_URL="${API_URL:-https://api.primelinorbulk.com}"
LOCAL_API="${LOCAL_API:-http://127.0.0.1:4001}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/primelinorbulk-backups}"
KEEP_BACKUPS=5

STEP="starting"
LIVE_CHANGED=no
LOCKED=no
EXPLAINED=no

say()  { STEP="$1"; printf '\n==> %s\n' "$1"; }
ok()   { printf '    OK: %s\n' "$1"; }
warn() { printf '    WARNING: %s\n' "$1" >&2; }
die()  { EXPLAINED=yes; printf '\nSTOPPED: %s\n' "$1" >&2; exit 1; }

# Uses sudo only when the current user can't write to the web folder.
as_web() {
  if [ -w "$WEB_ROOT" ]; then "$@"; else sudo "$@"; fi
}

# Runs on every exit. Only suggests a rollback once something live has
# changed; before that, it would undo the previous, working deploy.
on_exit() {
  local code=$?
  [ "$LOCKED" = no ] || rmdir "$BACKUP_DIR/.lock" 2>/dev/null || true
  [ "$code" -ne 0 ] && [ "$EXPLAINED" = no ] || return 0
  printf '\nFAILED while: %s\n' "$STEP" >&2
  if [ "$LIVE_CHANGED" = yes ]; then
    printf 'To undo this deploy: ./deployment.sh rollback\n' >&2
  else
    printf 'The live site was not changed. Fix the error above and run this again.\n' >&2
  fi
}

preflight() {
  say "Checking the server"
  local tool
  for tool in git node npm curl "$@"; do
    command -v "$tool" >/dev/null || die "'$tool' is not installed or not on PATH."
  done
  node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit((a===20&&b>=19)||(a===22&&b>=12)||a>22?0:1)' \
    || die "Node $(node -v) is too old. Use Node 20.19+ or 22.12+."
  mkdir -p "$BACKUP_DIR"
  chmod 700 "$BACKUP_DIR"
  # Only one deploy at a time.
  if ! mkdir "$BACKUP_DIR/.lock" 2>/dev/null; then
    die "Another deploy is running. If you are sure it is not, run: rmdir '$BACKUP_DIR/.lock'"
  fi
  LOCKED=yes
  ok "tools and Node $(node -v)"
}

check_backend_setup() {
  [ -f "$ROOT/backend/.env" ] || die "backend/.env is missing."
  # Restarting a PM2 app that runs from another folder would quietly keep
  # the old code live, so confirm it is this copy.
  local cwd
  cwd="$(pm2 jlist 2>/dev/null | node -e '
    let s=""; process.stdin.on("data",d=>s+=d).on("end",()=>{
      const list=JSON.parse(s.slice(s.indexOf("[{")===-1?s.lastIndexOf("[]"):s.indexOf("[{")));
      const app=list.find(p=>p.name===process.argv[1]);
      console.log(app?app.pm2_env.pm_cwd:"");
    })' "$PM2_APP")" || die "Could not read the PM2 process list."
  [ -n "$cwd" ] || die "PM2 has no app named '$PM2_APP'. Check 'pm2 list'."
  case "$(cd "$cwd" && pwd -P)/" in
    "$(cd "$ROOT" && pwd -P)"/*) ok "PM2 app '$PM2_APP' runs from this project" ;;
    *) die "PM2 app '$PM2_APP' runs from $cwd, not from $ROOT. Run this script in that copy." ;;
  esac
}

update_code() {
  say "Getting the latest code"
  local branch
  branch="$(git -C "$ROOT" symbolic-ref --quiet --short HEAD)" \
    || die "No branch is checked out (normal after a rollback). Run: git checkout <branch>"
  [ -z "$(git -C "$ROOT" status --porcelain --untracked-files=no)" ] \
    || die "Files were edited on the server. See 'git status', then commit or undo them."
  # What is live now: the last finished deploy, or on first use this checkout.
  [ -f "$BACKUP_DIR/deployed-commit" ] || git -C "$ROOT" rev-parse HEAD > "$BACKUP_DIR/deployed-commit"
  PREVIOUS_COMMIT="$(cat "$BACKUP_DIR/deployed-commit")"
  git -C "$ROOT" pull --ff-only origin "$branch"
  ok "branch '$branch' at $(git -C "$ROOT" log -1 --format='%h %s')"
}

build_frontend() {
  say "Building the frontend"
  (
    cd "$ROOT/frontend"
    npm ci --no-audit --no-fund
    VITE_API_BASE_URL="$API_URL/api/v1" VITE_USE_MOCK_CATALOG=false npm run build
  )
  [ -s "$ROOT/frontend/dist/index.html" ] || die "The build made no index.html."
  [ -s "$ROOT/frontend/dist/seo-content.json" ] || die "The build made no seo-content.json."
  grep -rqF "$API_URL/api/v1" "$ROOT/frontend/dist/assets" \
    || die "The build does not point at $API_URL."
  ok "built for $API_URL"
}

backup_database() {
  say "Backing up the database"
  local file
  file="$BACKUP_DIR/db-$STAMP.dump"
  # The connection details go through the environment, never the command
  # line. Prisma-only URL options (?schema=) are dropped; pg_dump rejects them.
  (
    cd "$ROOT/backend"
    umask 077
    node -e '
      require("dotenv").config({ quiet: true });
      const u = new URL(process.env.DATABASE_URL);
      const env = { ...process.env, PGHOST: u.hostname, PGPORT: u.port || "5432",
        PGUSER: decodeURIComponent(u.username), PGPASSWORD: decodeURIComponent(u.password),
        PGDATABASE: decodeURIComponent(u.pathname.slice(1)) };
      for (const k of ["PGUSER", "PGPASSWORD"]) if (!env[k]) delete env[k];
      if (u.searchParams.get("sslmode")) env.PGSSLMODE = u.searchParams.get("sslmode");
      const r = require("child_process").spawnSync("pg_dump",
        ["-Fc", "--no-owner", "--no-privileges", "-f", process.argv[1]], { env, stdio: "inherit" });
      process.exit(r.status === null ? 1 : r.status);
    ' "$file"
  )
  [ -s "$file" ] || die "The database backup is empty."
  ok "$file"
}

install_backend() {
  (
    cd "$ROOT/backend"
    # Dev packages are included because the Prisma command is one of them.
    npm ci --include=dev --no-audit --no-fund
    npm run prisma:generate
  )
}

restart_backend() {
  say "Restarting the backend"
  pm2 restart "$PM2_APP" --update-env
  local i
  for i in $(seq 1 30); do
    if curl -fsS -m 3 "$LOCAL_API/health" >/dev/null 2>&1; then
      pm2 save >/dev/null || warn "'pm2 save' failed; the app may not start after a reboot."
      ok "backend is healthy"
      return 0
    fi
    sleep 1
  done
  pm2 logs "$PM2_APP" --lines 40 --nostream || true
  die "The backend is not healthy after 30 seconds (log above). To undo: ./deployment.sh rollback"
}

deploy_backend() {
  if [ ! -d "$ROOT/backend/node_modules/dotenv" ]; then
    say "Installing the backend for the first time"
    install_backend
  fi
  backup_database

  # Lets the backend send full page content, link previews and real 404s.
  if ! grep -qE '^FRONTEND_DIST_DIR=.+' "$ROOT/backend/.env"; then
    printf '\nFRONTEND_DIST_DIR=%s\n' "$WEB_ROOT" >> "$ROOT/backend/.env"
    ok "added FRONTEND_DIST_DIR=$WEB_ROOT to backend/.env"
  fi

  say "Installing the backend"
  install_backend
  say "Updating the database structure"
  (cd "$ROOT/backend" && npm run prisma:deploy)
  restart_backend
}

publish_frontend() {
  say "Publishing the frontend"
  [ -d "$WEB_ROOT" ] || die "$WEB_ROOT does not exist."
  # Only the pages and scripts change between deploys, so the backup skips images.
  tar -C "$WEB_ROOT" --exclude='./images' -czf "$BACKUP_DIR/web-$STAMP.tar.gz" .
  ok "current version saved to $BACKUP_DIR/web-$STAMP.tar.gz"

  # index.html goes last, so it never points at files that aren't there yet.
  # Old files in assets/ stay, so visitors with an open page don't hit errors.
  local item
  for item in "$ROOT/frontend/dist"/*; do
    [ "$(basename "$item")" = "index.html" ] || as_web cp -R "$item" "$WEB_ROOT/"
  done
  as_web cp "$ROOT/frontend/dist/index.html" "$WEB_ROOT/index.html.new"
  as_web mv -f "$WEB_ROOT/index.html.new" "$WEB_ROOT/index.html"
  ok "published to $WEB_ROOT"
}

# Keeps the newest few of the files this script made, and nothing else.
prune_backups() {
  local pattern old
  for pattern in 'db-*.dump' 'web-*.tar.gz'; do
    find "$BACKUP_DIR" -maxdepth 1 -type f -name "$pattern" | sort -r | tail -n +$((KEEP_BACKUPS + 1)) |
      while IFS= read -r old; do rm -f -- "$old"; done
  done
}

status_of() { curl -s -o /dev/null -m 15 -w '%{http_code}' "$1" || true; }

check_live() {
  say "Checking the live site"
  local failed=0 type
  [ "$(status_of "$API_URL/health")" = 200 ] && ok "API is up" || { warn "API is not answering at $API_URL/health"; failed=1; }
  [ "$(status_of "$SITE_URL/")" = 200 ] && ok "homepage opens" || { warn "homepage does not open"; failed=1; }
  type="$(curl -s -o /dev/null -m 15 -w '%{content_type}' "$SITE_URL/sitemap.xml" || true)"
  case "$type" in
    *xml*) ok "sitemap is XML" ;;
    *) warn "sitemap is not XML yet: Nginx needs deploy/nginx-primelinorbulk.conf" ;;
  esac
  [ "$(status_of "$SITE_URL/no-such-page-check")" = 404 ] && ok "missing pages return 404" \
    || warn "missing pages do not return 404 yet: Nginx needs deploy/nginx-primelinorbulk.conf"
  return "$failed"
}

rollback() {
  local state="$BACKUP_DIR/last-deploy" commit="" web="" target=""
  [ -f "$state" ] || die "There is no earlier deploy to go back to."
  { read -r commit; read -r target; read -r web; } < "$state" || true
  [ -z "$(git -C "$ROOT" status --porcelain --untracked-files=no)" ] \
    || die "Files were edited on the server. See 'git status' first."
  git -C "$ROOT" cat-file -e "$commit^{commit}" || die "Commit $commit was not found."

  if [ "$target" != frontend ]; then
    say "Putting back the previous backend"
    check_backend_setup
    git -C "$ROOT" checkout --detach "$commit"
    install_backend
    restart_backend
  fi
  printf '%s\n' "$commit" > "$BACKUP_DIR/deployed-commit"
  if [ -n "$web" ] && [ -f "$web" ]; then
    say "Putting back the previous frontend"
    as_web tar -C "$WEB_ROOT" -xzf "$web"
    ok "restored $web"
  fi
  printf '\nRolled back. The database was not changed; its backups are in %s.\n' "$BACKUP_DIR"
  printf 'Before the next deploy, run: git checkout <branch>\n'
}

main() {
  local target="${1:-all}"
  [ "$#" -le 1 ] || die "Use one option: all, backend, frontend, check or rollback."
  case "$target" in
    all|backend|frontend|rollback|check) ;;
    *) die "Unknown option '$target'. Use: all, backend, frontend, check or rollback." ;;
  esac

  if [ "$target" = check ]; then check_live; return; fi

  trap on_exit EXIT
  STAMP="$(date +%Y%m%d-%H%M%S)"
  PREVIOUS_COMMIT=""

  if [ "$target" = rollback ]; then preflight pm2 tar; rollback; return; fi

  case "$target" in
    all) preflight pm2 pg_dump tar ;;
    backend) preflight pm2 pg_dump ;;
    frontend) preflight tar ;;
  esac
  [ "$target" = frontend ] || check_backend_setup
  [ "$target" = backend ] || [ -d "$WEB_ROOT" ] || die "$WEB_ROOT does not exist."

  update_code
  [ "$target" = backend ] || build_frontend

  # Recorded before anything live changes, so a half-finished deploy can be undone.
  local web=""
  [ "$target" = backend ] || web="$BACKUP_DIR/web-$STAMP.tar.gz"
  printf '%s\n%s\n%s\n' "$PREVIOUS_COMMIT" "$target" "$web" > "$BACKUP_DIR/last-deploy"
  LIVE_CHANGED=yes

  # Backend first: the new frontend needs the new API.
  [ "$target" = frontend ] || deploy_backend
  [ "$target" = backend ] || publish_frontend
  git -C "$ROOT" rev-parse HEAD > "$BACKUP_DIR/deployed-commit"
  prune_backups

  check_live || die "Deployed, but the live check failed. To undo: ./deployment.sh rollback"
  printf '\nDone. To undo: ./deployment.sh rollback\n'
}

# Wrapped in main() so that updating this file mid-deploy can't break the run.
main "$@"
exit
