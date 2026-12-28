# Launch checklist

**Launched on 28 December 2026** (steps 1 to 5 done). Still open: a real test enquiry, steps 6 and 7.
The old version, database and Nginx config are in `~/primelinorbulk-backups` on the server.

**Steps 2 and 3 are automated.** On the server, in the project folder:

```bash
git rev-parse HEAD        # first time only: note this, it is the version live today
git fetch && git checkout rotation && git pull
./deployment.sh           # database backup, build, backend, frontend, checks
```

If something goes wrong: `./deployment.sh rollback`. Other options are listed at the top of the script.
On the very first run, rollback restores the old frontend, but for the old backend check out the commit you noted and restart PM2.
Nginx (step 4) is still done by hand, once.

Order matters: backend first, then frontend, then Nginx. The site keeps working between steps. There are no database migrations.

## 1. Before you start
- [ ] Back up the database (see `backend/DEPLOYMENT.md`)
- [ ] Keep a copy of the current `/var/www/primelinorbulk` folder and Nginx config

## 2. Backend
- [ ] Deploy the code and run `npm ci` (there is one new library, `sharp`)
- [ ] Add `FRONTEND_DIST_DIR=/var/www/primelinorbulk` to the backend `.env`
- [ ] Restart: `pm2 restart primelinorbulk-api`

## 3. Frontend
- [ ] Build with `VITE_API_BASE_URL=https://api.primelinorbulk.com/api/v1 npm run build`
- [ ] Copy `frontend/dist/` to `/var/www/primelinorbulk`, including `seo-content.json`

## 4. Nginx
- [ ] Merge `deploy/nginx-primelinorbulk.conf` into the live config, keeping the Certbot lines
- [ ] Run `sudo nginx -t`. Only if it passes: `sudo systemctl reload nginx`

## 5. Check
```bash
curl -sI https://primelinorbulk.com/no-such-page | head -1          # 404
curl -sI https://www.primelinorbulk.com/ | grep -i location         # https://primelinorbulk.com/
curl -s  https://primelinorbulk.com/sitemap.xml | head -3           # XML, not HTML
curl -s  https://primelinorbulk.com/custom-t-shirts | grep '<title>' # Custom T-Shirts in Bulk...
curl -sI -H 'Accept-Encoding: gzip' https://primelinorbulk.com/seo-content.json | grep -i encoding  # gzip
```
- [ ] Send yourself a product link on WhatsApp: it should show the name and photo
- [ ] Submit one real test enquiry from the Contact page and find it in Admin
- [ ] Sign in to Admin and upload one product image

## 6. Shrink existing images (on the server, in `backend/`)
- [ ] Preview: `node scripts/shrinkCatalogImages.js`
- [ ] Apply: `node scripts/shrinkCatalogImages.js --apply`
- [ ] Keep the `image-shrink-....jsonl` file it creates. It is the undo record. Original images are never deleted.

## 7. Google
- [ ] Search Console: add `primelinorbulk.com` as a Domain property and verify it by DNS
- [ ] Submit `https://primelinorbulk.com/sitemap.xml`
- [ ] Use URL Inspection to request indexing for the homepage, `/custom-t-shirts`, `/custom-polo-t-shirts`, `/corporate-uniforms` and `/t-shirt-printing-noida`
- [ ] Check a priced product in Google's Rich Results Test
- [ ] Google Business Profile: address, phone, hours and rating checked on Google on 28 December 2026. Still to do: check the map pin, add real photos, and ask recent customers for reviews

## Undo
Put back the old Nginx config and frontend folder, and redeploy the previous backend.
