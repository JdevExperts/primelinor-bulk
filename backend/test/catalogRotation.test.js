const test = require("node:test");
const assert = require("node:assert/strict");
const {
  currentRotationBucket,
  rotationRank,
  compareByRotation,
  hasMeaningfulProductFilter,
  shouldUseRotatingOrder,
} = require("../src/services/catalogRotation");

const DAY = 86400000;

// Align an arbitrary UTC instant down to the start of its own 3-day bucket,
// so the boundary tests below control exactly where "start" falls rather
// than assuming an arbitrary calendar date happens to be bucket-aligned.
function alignToBucketStart(ms) {
  const epochDay = Math.floor(ms / DAY);
  return Math.floor(epochDay / 3) * 3 * DAY;
}

test("currentRotationBucket: stable across an entire 3-day period", () => {
  const start = alignToBucketStart(Date.UTC(2026, 0, 6, 0, 0, 0));
  const bucket = currentRotationBucket(start);
  assert.equal(currentRotationBucket(start + 1), bucket);
  assert.equal(currentRotationBucket(start + DAY), bucket);
  assert.equal(currentRotationBucket(start + 2 * DAY), bucket);
  assert.equal(currentRotationBucket(start + 3 * DAY - 1), bucket);
});

test("currentRotationBucket: changes exactly at the 3-day boundary", () => {
  const start = alignToBucketStart(Date.UTC(2026, 0, 6, 0, 0, 0));
  const bucket = currentRotationBucket(start);
  assert.equal(currentRotationBucket(start + 3 * DAY), bucket + 1);
});

test("currentRotationBucket: derived from UTC epoch time, immune to local timezone", () => {
  // Date.now()/epoch ms carry no timezone — this just documents that
  // currentRotationBucket has no timezone-dependent branch at all.
  const now = Date.UTC(2026, 5, 15, 12, 0, 0);
  assert.equal(currentRotationBucket(now), Math.floor(Math.floor(now / DAY) / 3));
});

test("rotationRank + compareByRotation: same bucket, same products -> identical order every time", () => {
  const products = [{ id: "p1", productCode: "PL-A-001" }, { id: "p2", productCode: "PL-B-001" }, { id: "p3", productCode: "PL-C-001" }];
  const bucket = 100;
  const orderA = [...products].sort((a, b) => compareByRotation(bucket, a, b)).map((p) => p.id);
  const orderB = [...products].sort((a, b) => compareByRotation(bucket, a, b)).map((p) => p.id);
  assert.deepEqual(orderA, orderB);
});

test("compareByRotation: different bucket produces a different order (for a set large enough to make a fixed point implausible)", () => {
  const products = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, productCode: `PL-X-${String(i).padStart(3, "0")}` }));
  const orderBucketA = [...products].sort((a, b) => compareByRotation(1, a, b)).map((p) => p.id);
  const orderBucketB = [...products].sort((a, b) => compareByRotation(2, a, b)).map((p) => p.id);
  assert.notDeepEqual(orderBucketA, orderBucketB);
});

test("compareByRotation: full deterministic order sliced into pages matches concatenating two separately-requested pages, no duplicates or gaps", () => {
  const products = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, productCode: `PL-X-${String(i).padStart(3, "0")}` }));
  const bucket = 42;
  const fullOrder = [...products].sort((a, b) => compareByRotation(bucket, a, b));

  const page1 = [...products].sort((a, b) => compareByRotation(bucket, a, b)).slice(0, 4);
  const page2 = [...products].sort((a, b) => compareByRotation(bucket, a, b)).slice(4, 8);

  assert.deepEqual(page1.map((p) => p.id), fullOrder.slice(0, 4).map((p) => p.id));
  assert.deepEqual(page2.map((p) => p.id), fullOrder.slice(4, 8).map((p) => p.id));

  const seen = new Set([...page1, ...page2].map((p) => p.id));
  assert.equal(seen.size, 8, "no duplicate product across independently-sorted pages");
});

test("rotationRank: uses product.id and the bucket only — a mutable field like name never affects it", () => {
  const bucket = 7;
  const rankById = rotationRank(bucket, "same-id");
  assert.equal(rotationRank(bucket, "same-id"), rankById, "stable for the same id");
  assert.notEqual(rotationRank(bucket, "different-id"), rankById);
});

test("compareByRotation: tie-breaker is deterministic Product Code order when the hash ties", () => {
  // Force a tie by comparing a product against itself under a different id
  // that happens to produce the same rank is impractical to engineer for
  // md5; instead verify the comparator falls back to a strict productCode
  // comparison whenever ranks are equal, using two records that share one
  // synthetic rank via a stubbed id producing identical hash input.
  const bucket = "b";
  const a = { id: "same", productCode: "PL-A-001" };
  const b = { id: "same", productCode: "PL-B-001" };
  // Same bucket + same id -> identical rank -> falls through to productCode.
  assert.equal(compareByRotation(bucket, a, b), a.productCode.localeCompare(b.productCode));
});

test("hasMeaningfulProductFilter: false for a bare query", () => {
  assert.equal(hasMeaningfulProductFilter({}), false);
});

test("hasMeaningfulProductFilter: true for each individual filter type", () => {
  assert.equal(hasMeaningfulProductFilter({ category: "tshirts" }), true);
  assert.equal(hasMeaningfulProductFilter({ material: "cotton" }), true);
  assert.equal(hasMeaningfulProductFilter({ color: "navy" }), true);
  assert.equal(hasMeaningfulProductFilter({ customizable: true }), true);
  assert.equal(hasMeaningfulProductFilter({ customizable: false }), true);
  assert.equal(hasMeaningfulProductFilter({ minGsm: 160 }), true);
  assert.equal(hasMeaningfulProductFilter({ maxGsm: 240 }), true);
  assert.equal(hasMeaningfulProductFilter({ minMoq: 10 }), true);
  assert.equal(hasMeaningfulProductFilter({ maxMoq: 500 }), true);
  assert.equal(hasMeaningfulProductFilter({ minPrice: 0 }), true);
  assert.equal(hasMeaningfulProductFilter({ maxPrice: 1000 }), true);
});

test("shouldUseRotatingOrder: true only for the bare 'recommended', no-search, no-filter case", () => {
  assert.equal(shouldUseRotatingOrder({ sort: "recommended" }), true);
});

test("shouldUseRotatingOrder: false when a search query is present", () => {
  assert.equal(shouldUseRotatingOrder({ sort: "recommended", search: "polo" }), false);
});

test("shouldUseRotatingOrder: false when a category filter is present", () => {
  assert.equal(shouldUseRotatingOrder({ sort: "recommended", category: "tshirts" }), false);
});

test("shouldUseRotatingOrder: false when any other catalogue filter is present", () => {
  assert.equal(shouldUseRotatingOrder({ sort: "recommended", material: "cotton" }), false);
  assert.equal(shouldUseRotatingOrder({ sort: "recommended", customizable: true }), false);
  assert.equal(shouldUseRotatingOrder({ sort: "recommended", minPrice: 100 }), false);
});

test("shouldUseRotatingOrder: false for any explicit sort choice", () => {
  assert.equal(shouldUseRotatingOrder({ sort: "price_asc" }), false);
  assert.equal(shouldUseRotatingOrder({ sort: "price_desc" }), false);
  assert.equal(shouldUseRotatingOrder({ sort: "moq_asc" }), false);
  assert.equal(shouldUseRotatingOrder({ sort: "newest" }), false);
});

test("shouldUseRotatingOrder: `rotate` lets a category shelf rotate, but never overrides search, sort or other filters", () => {
  const shelf = { sort: "recommended", category: "apparel", rotate: true };
  assert.equal(shouldUseRotatingOrder(shelf), true);
  assert.equal(shouldUseRotatingOrder({ ...shelf, search: "polo" }), false);
  assert.equal(shouldUseRotatingOrder({ ...shelf, sort: "newest" }), false);
  assert.equal(shouldUseRotatingOrder({ ...shelf, color: "navy" }), false);
});

test("Products page keeps the API's rotated order instead of re-sorting it", async () => {
  // filterProducts.js uses Vite-style extensionless imports, so check the source.
  const fs = require("node:fs");
  const path = require("node:path");
  const source = fs.readFileSync(path.join(__dirname, "../../frontend/src/utils/filterProducts.js"), "utf8");
  const recommended = source.slice(source.indexOf('case "recommended"'), source.indexOf("export function pageNumbers"));
  assert.match(recommended, /\n      return list;\n/);
});
