/**
 * Public catalogue discovery rotation (Products page, default/unfiltered
 * browsing only). Rotates which products appear first every 3 days so
 * repeat visitors — and products deep in the catalogue — aren't always
 * shown the same order, without per-user randomization, a cron job, a
 * stored rank column, or any new infrastructure.
 *
 * The whole scheme is: everyone gets the same order for a given 3-day
 * "bucket" (derived purely from wall-clock time, computed fresh on every
 * request — nothing is persisted), and that order is a deterministic hash
 * of (bucket, product.id) so it's stable within the bucket and pagination
 * across separate requests never duplicates or drops a product.
 */
const crypto = require("crypto");

const ROTATION_PERIOD_DAYS = 3;
const MS_PER_DAY = 86400000;

/**
 * `now` is epoch milliseconds (already UTC — Date.now() has no timezone),
 * so bucket boundaries are identical for every server/user regardless of
 * local time. Bucket N covers epoch days [N*3, N*3+3) — e.g. bucket 0 is
 * days 0-2, bucket 1 is days 3-5. The boundary itself falls at UTC
 * midnight of whichever day starts the next 3-day window; a request one
 * millisecond before that midnight is still the old bucket, one
 * millisecond after is the new one.
 */
function currentRotationBucket(now = Date.now()) {
  const epochDay = Math.floor(now / MS_PER_DAY);
  return Math.floor(epochDay / ROTATION_PERIOD_DAYS);
}

/**
 * Deterministic per-product rank for one bucket: md5(bucket:productId) as a
 * hex string, compared lexicographically. Product.id (immutable, already
 * the primary key) is the only input besides the bucket — never a mutable
 * field like name, so a rename can't reshuffle discovery order mid-bucket.
 */
function rotationRank(bucket, productId) {
  return crypto.createHash("md5").update(`${bucket}:${productId}`).digest("hex");
}

/**
 * Comparator for Array.prototype.sort. Ties (astronomically unlikely for
 * md5, but always possible in principle) break on Product Code, which is
 * unique and stable — never on a mutable field.
 */
function compareByRotation(bucket, a, b) {
  const ra = rotationRank(bucket, a.id);
  const rb = rotationRank(bucket, b.id);
  if (ra !== rb) return ra < rb ? -1 : 1;
  return (a.productCode || "").localeCompare(b.productCode || "");
}

/**
 * True when the products list query has any filter that expresses buyer
 * intent (category, solution-adjacent attribute filters, price range,
 * etc.) — rotation is discovery-only and steps aside the moment a
 * customer has actually narrowed the catalogue down.
 */
function hasMeaningfulProductFilter(query) {
  return Boolean(
    query.category ||
      query.material ||
      query.color ||
      query.customizable !== undefined ||
      query.minGsm !== undefined ||
      query.maxGsm !== undefined ||
      query.minMoq !== undefined ||
      query.maxMoq !== undefined ||
      query.minPrice !== undefined ||
      query.maxPrice !== undefined,
  );
}

/**
 * Rotation applies only to plain discovery browsing: the default
 * "recommended" sort, no search text, and no other filter active. Search
 * relevance, an explicit sort choice, and any filtered listing all keep
 * their existing (pre-rotation) ordering untouched.
 */
function shouldUseRotatingOrder(query) {
  if (query.sort !== "recommended" || query.search) return false;
  // `rotate` is the homepage shelf: one category, but still discovery, so it
  // rotates. Category landing pages don't send it and keep Admin's order.
  const { category, ...otherFilters } = query;
  return !hasMeaningfulProductFilter(query.rotate ? otherFilters : query);
}

module.exports = {
  ROTATION_PERIOD_DAYS,
  currentRotationBucket,
  rotationRank,
  compareByRotation,
  hasMeaningfulProductFilter,
  shouldUseRotatingOrder,
};
