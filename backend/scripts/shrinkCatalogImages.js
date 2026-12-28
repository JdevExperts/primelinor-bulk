#!/usr/bin/env node
/**
 * Replaces large existing catalogue images (products, categories, solutions)
 * with smaller WebP copies. New uploads are already shrunk on upload
 * (services/imageOptimizer.js); this handles the ones uploaded before that.
 *
 * Safe by design: previews unless given --apply, uploads under NEW keys,
 * never deletes an original, and records every change so --rollback can put
 * the old URLs back.
 *
 *   node scripts/shrinkCatalogImages.js                     preview, changes nothing
 *   node scripts/shrinkCatalogImages.js --apply             upload copies + update the database
 *   node scripts/shrinkCatalogImages.js --rollback <file>   restore the previous URLs
 *
 * Unlike the one-time backfills, this is meant to be run on production.
 */
const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const prisma = require("../src/lib/prisma");
const products = require("../src/services/storage/productAssets");
const categories = require("../src/services/storage/categoryAssets");
const solutions = require("../src/services/storage/solutionAssets");
const { prepareCatalogUpload } = require("../src/services/imageOptimizer");
const { validateUploadedProductImage } = require("../src/services/productAssetValidation");

const MIN_BYTES = 200 * 1024;
const CONCURRENCY = 4;

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const ROLLBACK = args.includes("--rollback") ? args[args.indexOf("--rollback") + 1] : null;

const TABLES = {
  productAsset: { url: "url", key: "storageKey" },
  category: { url: "imageUrl", key: "imageStorageKey" },
  solution: { url: "imageUrl", key: "imageStorageKey" },
};

/** Only replaces the URL this script saw, so an admin's newer upload is never overwritten. */
function swapUrl(table, id, from, to) {
  const { url, key } = TABLES[table];
  return prisma[table].updateMany({ where: { id, [url]: from.url }, data: { [url]: to.url, [key]: to.key } });
}

async function loadRows() {
  const [assets, cats, sols] = await Promise.all([
    prisma.productAsset.findMany({ where: { active: true } }),
    prisma.category.findMany({ where: { imageUrl: { not: null } } }),
    prisma.solution.findMany({ where: { imageUrl: { not: null } } }),
  ]);
  return [
    ...assets.map((r) => ({ table: "productAsset", id: r.id, url: r.url, key: r.storageKey, store: products, makeKey: (n) => products.generateProductAssetKey(r.productId, n) })),
    ...cats.map((r) => ({ table: "category", id: r.id, url: r.imageUrl, key: r.imageStorageKey, store: categories, makeKey: (n) => categories.generateCategoryAssetKey(r.id, n) })),
    ...sols.map((r) => ({ table: "solution", id: r.id, url: r.imageUrl, key: r.imageStorageKey, store: solutions, makeKey: (n) => solutions.generateSolutionAssetKey(r.id, n) })),
  ].filter((row) => /^https?:\/\//.test(row.url));
}

async function shrink(row, record) {
  const response = await fetch(row.url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < MIN_BYTES) return null;

  const originalname = decodeURIComponent(new URL(row.url).pathname.split("/").pop());
  const check = validateUploadedProductImage({ buffer, size: buffer.length, originalname });
  if (!check.ok) throw new Error(check.message);
  const image = await prepareCatalogUpload({ buffer, originalname }, check.mimeType);
  if (image.buffer === buffer) return null;

  if (APPLY) {
    const key = row.makeKey(image.fileName);
    await row.store.putObject({ buffer: image.buffer, contentType: image.contentType, key });
    const to = { url: row.store.buildPublicUrl(key), key };
    // Written before the database changes: an interrupted run can still be undone.
    record({ table: row.table, id: row.id, from: { url: row.url, key: row.key }, to });
    await swapUrl(row.table, row.id, row, to);
  }
  return { before: buffer.length, after: image.buffer.length };
}

async function main() {
  if (ROLLBACK) {
    const changes = fs.readFileSync(ROLLBACK, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    let restored = 0;
    for (const change of changes) {
      restored += (await swapUrl(change.table, change.id, change.to, change.from)).count;
    }
    console.log(`Restored ${restored} of ${changes.length} images.`);
    return;
  }

  const rows = await loadRows();
  const logFile = path.join(process.cwd(), `image-shrink-${Date.now()}.jsonl`);
  const record = (change) => fs.appendFileSync(logFile, `${JSON.stringify(change)}\n`);
  const totals = { before: 0, after: 0, count: 0, failed: 0 };

  const queue = [...rows];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let row = queue.shift(); row; row = queue.shift()) {
        try {
          const result = await shrink(row, record);
          if (!result) continue;
          totals.before += result.before;
          totals.after += result.after;
          totals.count += 1;
        } catch (err) {
          totals.failed += 1;
          console.error(`Skipped ${row.table} ${row.id}: ${err.message}`);
        }
      }
    }),
  );

  const mb = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;
  console.log(`${APPLY ? "Shrunk" : "Would shrink"} ${totals.count} of ${rows.length} images: ${mb(totals.before)} to ${mb(totals.after)}. Skipped with errors: ${totals.failed}.`);
  if (APPLY && totals.count) console.log(`To undo: node scripts/shrinkCatalogImages.js --rollback ${logFile}`);
  if (!APPLY) console.log("Preview only. Add --apply to make the change.");
  if (totals.failed) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
