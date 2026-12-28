const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildWhere,
  applyPriceRange,
  sortProducts,
  categoryMembershipSortOrder,
  mergeRelatedProducts,
} = require("../src/controllers/products.controller");

test("buildWhere: always scopes to active products", () => {
  assert.deepEqual(buildWhere({}), { active: true });
});

test("buildWhere: maps category/material/customizable/color", () => {
  const where = buildWhere({
    category: "tshirts",
    material: "cotton",
    customizable: true,
    color: "navy",
  });
  // Matches the category itself or, for a parent like Apparel, its children.
  assert.deepEqual(where.categories.some.category.OR, [
    { slug: "tshirts" },
    { parent: { slug: "tshirts", active: true } },
  ]);
  assert.equal(where.material.equals, "cotton");
  assert.equal(where.customizable, true);
  assert.equal(where.colors.some.color.slug, "navy");
});

test("buildWhere: gsm/moq become gte/lte range clauses", () => {
  const where = buildWhere({ minGsm: 160, maxGsm: 240, minMoq: 10 });
  assert.deepEqual(where.gsm, { gte: 160, lte: 240 });
  assert.deepEqual(where.moq, { gte: 10 });
});

test("applyPriceRange: excludes quote-only products from a price-range filter", () => {
  const products = [
    { priceMode: "FIXED", fixedPrice: 100 },
    { priceMode: "QUOTE_ONLY" },
  ];
  const result = applyPriceRange(products, { minPrice: 0, maxPrice: 1000 });
  assert.equal(result.length, 1);
  assert.equal(result[0].priceMode, "FIXED");
});

test("applyPriceRange: no-op when neither bound is set", () => {
  const products = [{ priceMode: "QUOTE_ONLY" }];
  assert.equal(applyPriceRange(products, {}), products);
});

test("sortProducts: price_asc never silently no-ops (regression test for the old backend's bug)", () => {
  const products = [
    { name: "B", priceMode: "FIXED", fixedPrice: 300 },
    { name: "A", priceMode: "FIXED", fixedPrice: 100 },
    { name: "C", priceMode: "FIXED", fixedPrice: 200 },
  ];
  const sorted = sortProducts(products, "price_asc");
  assert.deepEqual(
    sorted.map((p) => p.fixedPrice),
    [100, 200, 300],
  );
});

test("sortProducts: moq_asc sorts ascending by moq", () => {
  const products = [
    { name: "B", moq: 50 },
    { name: "A", moq: 5 },
  ];
  const sorted = sortProducts(products, "moq_asc");
  assert.deepEqual(sorted.map((p) => p.moq), [5, 50]);
});

test("sortProducts: recommended falls back to sortOrder then name", () => {
  const products = [
    { name: "Z", sortOrder: 1 },
    { name: "A", sortOrder: 1 },
  ];
  const sorted = sortProducts(products, "recommended");
  assert.deepEqual(sorted.map((p) => p.name), ["A", "Z"]);
});

test("categoryMembershipSortOrder: finds the sortOrder for the matching category membership", () => {
  const product = {
    categories: [
      { sortOrder: 5, category: { slug: "promotional" } },
      { sortOrder: 0, category: { slug: "tshirts" } },
    ],
  };
  assert.equal(categoryMembershipSortOrder(product, "promotional"), 5);
  assert.equal(categoryMembershipSortOrder(product, "tshirts"), 0);
});

test("categoryMembershipSortOrder: null when no categorySlug given, or product has no matching membership", () => {
  const product = { categories: [{ sortOrder: 0, category: { slug: "tshirts" } }] };
  assert.equal(categoryMembershipSortOrder(product, undefined), null);
  assert.equal(categoryMembershipSortOrder(product, "polo"), null);
});

test("sortProducts: recommended + a category filter orders by THAT category's ProductCategory.sortOrder, not global Product.sortOrder", () => {
  const products = [
    { name: "Kit", sortOrder: 9, categories: [{ sortOrder: 0, category: { slug: "promotional" } }] },
    { name: "Cap", sortOrder: 1, categories: [{ sortOrder: 1, category: { slug: "promotional" } }] },
    { name: "Pen", sortOrder: 5, categories: [{ sortOrder: 2, category: { slug: "promotional" } }] },
  ];
  const sorted = sortProducts(products, "recommended", "promotional");
  assert.deepEqual(sorted.map((p) => p.name), ["Kit", "Cap", "Pen"]);
});

test("sortProducts: recommended with NO category filter keeps using global Product.sortOrder, unaffected by any ProductCategory.sortOrder", () => {
  const products = [
    { name: "Kit", sortOrder: 9, categories: [{ sortOrder: 0, category: { slug: "promotional" } }] },
    { name: "Cap", sortOrder: 1, categories: [{ sortOrder: 1, category: { slug: "promotional" } }] },
  ];
  const sorted = sortProducts(products, "recommended");
  assert.deepEqual(sorted.map((p) => p.name), ["Cap", "Kit"]);
});

test("sortProducts: recommended + a rotationBucket (no category filter) uses rotation order instead of Product.sortOrder", () => {
  const products = [
    { id: "p1", name: "A", sortOrder: 1, productCode: "PL-A-001" },
    { id: "p2", name: "B", sortOrder: 2, productCode: "PL-B-001" },
    { id: "p3", name: "C", sortOrder: 3, productCode: "PL-C-001" },
  ];
  const bySortOrder = sortProducts(products, "recommended", undefined, undefined).map((p) => p.id);
  const byRotation = sortProducts(products, "recommended", undefined, 999).map((p) => p.id);
  // Same input products either way, but driven by a different comparator —
  // both are valid permutations of the same 3 ids.
  assert.deepEqual([...byRotation].sort(), [...bySortOrder].sort());
  // Rotation is deterministic for a given bucket: calling it again with the
  // same bucket reproduces the exact same order.
  assert.deepEqual(sortProducts(products, "recommended", undefined, 999).map((p) => p.id), byRotation);
});

test("sortProducts: a category filter ignores rotationBucket entirely, keeping the existing per-category merchandising order", () => {
  const products = [
    { id: "p1", name: "Kit", sortOrder: 9, productCode: "PL-A-001", categories: [{ sortOrder: 0, category: { slug: "promotional" } }] },
    { id: "p2", name: "Cap", sortOrder: 1, productCode: "PL-B-001", categories: [{ sortOrder: 1, category: { slug: "promotional" } }] },
  ];
  const withoutRotation = sortProducts(products, "recommended", "promotional").map((p) => p.name);
  const withRotationArgPassed = sortProducts(products, "recommended", "promotional", 12345).map((p) => p.name);
  assert.deepEqual(withRotationArgPassed, withoutRotation);
  assert.deepEqual(withRotationArgPassed, ["Kit", "Cap"]);
});

test("sortProducts: an explicit sort (price_asc) ignores rotationBucket entirely", () => {
  const products = [
    { id: "p1", name: "A", fixedPrice: 200, priceMode: "FIXED" },
    { id: "p2", name: "B", fixedPrice: 100, priceMode: "FIXED" },
  ];
  const withoutRotation = sortProducts(products, "price_asc").map((p) => p.name);
  const withRotationArgPassed = sortProducts(products, "price_asc", undefined, 777).map((p) => p.name);
  assert.deepEqual(withRotationArgPassed, withoutRotation);
  assert.deepEqual(withRotationArgPassed, ["B", "A"]);
});

test("sortProducts: rotation-ordered page 1 + page 2 are non-overlapping slices of one stable full order (pagination safety)", () => {
  const products = Array.from({ length: 12 }, (_, i) => ({
    id: `p${i}`,
    name: `Product ${i}`,
    sortOrder: i,
    productCode: `PL-X-${String(i).padStart(3, "0")}`,
  }));
  const bucket = 555;
  const fullOrder = sortProducts(products, "recommended", undefined, bucket).map((p) => p.id);
  const page1 = sortProducts(products, "recommended", undefined, bucket).slice(0, 5).map((p) => p.id);
  const page2 = sortProducts(products, "recommended", undefined, bucket).slice(5, 10).map((p) => p.id);

  assert.deepEqual(page1, fullOrder.slice(0, 5));
  assert.deepEqual(page2, fullOrder.slice(5, 10));
  assert.equal(new Set([...page1, ...page2]).size, 10, "no product repeats across pages");
});

test("sortProducts: an explicit sort (price_asc) ignores category-specific sortOrder — it stays a literal, category-independent order", () => {
  const products = [
    { name: "A", fixedPrice: 200, priceMode: "FIXED", categories: [{ sortOrder: 9, category: { slug: "promotional" } }] },
    { name: "B", fixedPrice: 100, priceMode: "FIXED", categories: [{ sortOrder: 0, category: { slug: "promotional" } }] },
  ];
  const sorted = sortProducts(products, "price_asc", "promotional");
  assert.deepEqual(sorted.map((p) => p.name), ["B", "A"]);
});

test("mergeRelatedProducts: explicit curated relations always come first, in their given order", () => {
  const result = mergeRelatedProducts({
    explicit: [{ id: "b" }, { id: "a" }],
    samePrimaryCategory: [{ id: "c" }],
    sharedSecondaryCategory: [{ id: "d" }],
  });
  assert.deepEqual(result.map((p) => p.id), ["b", "a", "c", "d"]);
});

test("mergeRelatedProducts: fills remaining slots from same-primary-category before shared-secondary-category", () => {
  const result = mergeRelatedProducts({
    explicit: [],
    samePrimaryCategory: [{ id: "same-cat-1" }, { id: "same-cat-2" }],
    sharedSecondaryCategory: [{ id: "shared-secondary-1" }],
  });
  assert.deepEqual(result.map((p) => p.id), ["same-cat-1", "same-cat-2", "shared-secondary-1"]);
});

test("mergeRelatedProducts: dedupes by id across pools, keeping only the first (highest-priority) occurrence", () => {
  const result = mergeRelatedProducts({
    explicit: [{ id: "x" }],
    samePrimaryCategory: [{ id: "x" }, { id: "y" }],
    sharedSecondaryCategory: [{ id: "y" }, { id: "z" }],
  });
  assert.deepEqual(result.map((p) => p.id), ["x", "y", "z"]);
});

test("mergeRelatedProducts: caps at the given limit without ever exceeding it", () => {
  const result = mergeRelatedProducts(
    {
      explicit: [{ id: "1" }, { id: "2" }],
      samePrimaryCategory: [{ id: "3" }, { id: "4" }, { id: "5" }],
      sharedSecondaryCategory: [{ id: "6" }, { id: "7" }],
    },
    3,
  );
  assert.deepEqual(result.map((p) => p.id), ["1", "2", "3"]);
});

test("mergeRelatedProducts: 0 candidates across every pool yields an empty list, not an error", () => {
  const result = mergeRelatedProducts({ explicit: [], samePrimaryCategory: [], sharedSecondaryCategory: [] });
  assert.deepEqual(result, []);
});

test("mergeRelatedProducts: defaults to a limit of 8", () => {
  const explicit = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}` }));
  const result = mergeRelatedProducts({ explicit, samePrimaryCategory: [], sharedSecondaryCategory: [] });
  assert.equal(result.length, 8);
});
