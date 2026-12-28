const test = require("node:test");
const assert = require("node:assert/strict");
const { applyToTemplate, productLd } = require("../src/services/pageRenderer");
const content = require("../../frontend/src/content/seo.json");

const site = content.site;
const TEMPLATE =
  '<!doctype html><html><head><meta\n name="description"\n content="old" /><title>Old</title></head><body><div id="root"></div></body></html>';

test("applyToTemplate: replaces title and description, and fills the root", () => {
  const html = applyToTemplate(TEMPLATE, site, "/x", { title: "New", description: "Desc", body: "<h1>Hi</h1>" });
  assert.equal(html.match(/<title>/g).length, 1);
  assert.equal(html.match(/name="description"/g).length, 1);
  assert.ok(!html.includes("old"));
  assert.match(html, /<div id="root"><main[^>]*><h1>Hi<\/h1><\/main><\/div>/);
  assert.ok(html.includes(`<link rel="canonical" href="${site.url}/x">`));
});

test("applyToTemplate: escapes catalogue text in tags and JSON-LD, and survives $ patterns", () => {
  const html = applyToTemplate(TEMPLATE, site, "/x", {
    title: '"><script>alert(1)</script>',
    description: "cost $& $1",
    jsonLd: [{ name: "</script><script>alert(2)</script>" }],
  });
  assert.ok(!html.includes("<script>alert"));
  assert.ok(html.includes("cost $&amp; $1"));
});

test("applyToTemplate: noindex pages have no canonical", () => {
  const html = applyToTemplate(TEMPLATE, site, "/x", { title: "T", noindex: true });
  assert.ok(html.includes('content="noindex, nofollow"'));
  assert.ok(!html.includes("canonical"));
});

test("productLd: quote-only products are omitted; tiered prices become a range", () => {
  const product = { slug: "a", name: "A", unit: "piece", moq: 50, priceTiers: [] };
  assert.equal(productLd(site, { ...product, priceMode: "QUOTE_ONLY" }, [], ""), null);
  const { offers } = productLd(site, { ...product, priceMode: "TIERED", priceTiers: [{ unitPrice: "149" }, { unitPrice: "120" }] }, [], "");
  assert.equal(offers.lowPrice, 120);
  assert.equal(offers.highPrice, 149);
});

test("seo content: every path is unique, links resolve, and lengths suit search results", () => {
  const pages = [...content.categories, ...content.guides];
  const paths = [...Object.keys(content.pages), ...pages.map((page) => page.path)];
  assert.equal(new Set(paths).size, paths.length);
  const slugs = new Set(content.categories.map((page) => page.slug));
  for (const page of pages) for (const slug of page.related || page.links) assert.ok(slugs.has(slug), `${page.path} -> ${slug}`);
  for (const page of [...pages, ...Object.values(content.pages)]) {
    assert.ok(page.title.length <= 70, page.title);
    assert.ok(page.description.length <= 160, page.description);
  }
  const titles = [...pages, ...Object.values(content.pages)].map((page) => page.title);
  assert.equal(new Set(titles).size, titles.length);
});
