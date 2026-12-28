/**
 * Server-sent HTML for the public site.
 *
 * The frontend is a client-rendered React app, so on its own every URL
 * returns the same empty shell: link previews (WhatsApp, LinkedIn) show no
 * product, and a missing page still answers 200. This takes the built
 * index.html and fills in that URL's title, description, share image,
 * structured data and readable content. React then replaces the contents of
 * #root when it starts, so the app itself is unchanged.
 *
 * Needs FRONTEND_DIST_DIR (the folder Nginx serves). Page wording comes from
 * seo-content.json in that folder, emitted by the frontend build, so both
 * sides always use the same text.
 */
const fs = require("node:fs/promises");
const path = require("node:path");
const prisma = require("../lib/prisma");
const { effectivePrice } = require("./pricing");
const { inCategory } = require("./categoryFilter");
const { selectPrimaryImage } = require("./productImageSelection");
const { buildCustomerGallery } = require("./productGallery");

const PRODUCT_INCLUDE = {
  primaryCategory: { select: { slug: true, name: true, active: true } },
  priceTiers: { orderBy: { minQty: "asc" } },
  assets: { where: { active: true }, orderBy: { sortOrder: "asc" } },
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// App screens that are real pages but must never be indexed.
const PRIVATE_RE = /^\/(quote|customize|admin)(\/|$)/;

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** JSON inside a <script>: "<" must be escaped or catalogue text could close the tag. */
function jsonLdTag(data, marker = "page-jsonld") {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script type="application/ld+json" data-seo="${marker}">${json}</script>`;
}

const link = (href, label) => `<a href="${esc(href)}">${esc(label)}</a>`;
const list = (items) => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>` : "");
const faqHtml = (faqs) =>
  faqs?.length
    ? `<h2>Common questions</h2>${faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}`
    : "";

function rupees(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

function productLine(product) {
  const price = effectivePrice(product);
  const facts = [price != null ? `${rupees(price)} per ${product.unit}` : "Price on request", `MOQ ${product.moq}`];
  return `${link(`/products/${product.slug}`, product.name)} (${esc(facts.join(", "))})`;
}

function breadcrumbLd(site, crumbs) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, href], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: `${site.url}${href}`,
    })),
  };
}

function faqLd(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

function businessLd(site) {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${site.url}/#business`,
    name: site.name,
    alternateName: site.legalName,
    url: site.url,
    image: `${site.url}${site.defaultImage}`,
    telephone: site.phone,
    email: site.email,
    address: { "@type": "PostalAddress", ...site.address },
    areaServed: { "@type": "Country", name: "India" },
    sameAs: site.sameAs,
  };
}

/**
 * Google's product result needs a price (or real reviews), so quote-only
 * products return null rather than invalid markup.
 */
function productLd(site, product, images, description) {
  const url = `${site.url}/products/${product.slug}`;
  const base = { priceCurrency: "INR", availability: "https://schema.org/InStock", url };
  let offers = null;
  if (product.priceMode === "TIERED" && product.priceTiers?.length) {
    const prices = product.priceTiers.map((tier) => Number(tier.unitPrice));
    offers = {
      "@type": "AggregateOffer",
      ...base,
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: prices.length,
    };
  } else if (product.priceMode === "FIXED" && product.fixedPrice != null) {
    offers = {
      "@type": "Offer",
      ...base,
      price: Number(product.fixedPrice),
      eligibleQuantity: { "@type": "QuantitativeValue", minValue: product.moq },
    };
  }
  if (!offers) return null;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    sku: product.productCode || product.slug,
    image: images,
    brand: { "@type": "Brand", name: site.name },
    offers,
  };
}

/* ---------- Page builders: each returns { title, description, body, ... } or null (404) ---------- */

async function productPage(slug, { site, categories }) {
  const product = await prisma.product.findFirst({
    where: { slug, active: true },
    include: { ...PRODUCT_INCLUDE, specifications: { orderBy: { sortOrder: "asc" } } },
  });
  if (!product) return null;

  const primary = selectPrimaryImage(product.assets);
  const gallery = buildCustomerGallery(product.assets).map((image) => image.url);
  const images = [...new Set([primary?.url, ...gallery].filter(Boolean))];
  const description = product.seoDescription || product.description || product.longSpec;
  const category = product.primaryCategory?.active ? product.primaryCategory : null;
  const categoryPage = category && categories.find((page) => page.slug === category.slug);

  const crumbs = [["Home", "/"], ["Products", "/products"]];
  if (categoryPage) crumbs.push([categoryPage.label, categoryPage.path]);
  crumbs.push([product.name, `/products/${slug}`]);

  return {
    title: product.seoTitle || `${product.name} in Bulk | ${site.name}`,
    description,
    ogType: "product",
    image: images[0],
    jsonLd: [breadcrumbLd(site, crumbs), productLd(site, product, images, description)],
    body:
      `<p>${crumbs.slice(0, -1).map(([name, href]) => link(href, name)).join(" / ")}</p>` +
      `<h1>${esc(product.name)}</h1>` +
      (images[0] ? `<img src="${esc(images[0])}" alt="${esc(primary?.alt || product.name)}" width="480">` : "") +
      `<p>${esc(product.description)}</p>` +
      `<p>Minimum order: ${esc(product.moq)}</p>` +
      (product.priceMode === "TIERED"
        ? `<h2>Price by quantity</h2>${list(
            product.priceTiers.map((tier) =>
              esc(`${tier.minQty}${tier.maxQty ? `–${tier.maxQty}` : "+"}: ${rupees(tier.unitPrice)} per ${product.unit}`),
            ),
          )}`
        : "") +
      (product.specifications.length
        ? `<h2>Product details</h2>${list(product.specifications.map((s) => esc(`${s.label}: ${s.value}`)))}`
        : ""),
  };
}

async function solutionPage(slug, { site }) {
  const solution = await prisma.solution.findFirst({
    where: { slug, active: true },
    include: { products: { orderBy: { sortOrder: "asc" }, include: { product: { include: PRODUCT_INCLUDE } } } },
  });
  if (!solution) return null;
  const products = solution.products.map((row) => row.product).filter((product) => product?.active);
  return {
    title: `Custom Merchandise for ${solution.name} | ${site.name}`,
    description: solution.hubDescription || solution.heroCopy,
    image: solution.imageUrl,
    jsonLd: [breadcrumbLd(site, [["Home", "/"], ["Solutions", "/solutions"], [solution.name, `/solutions/${slug}`]])],
    body:
      `<h1>${esc(solution.heroTitle || solution.name)}</h1><p>${esc(solution.heroCopy)}</p>` +
      `<h2>Recommended products</h2>${list(products.map(productLine))}`,
  };
}

async function categoryPage(page, { site, categories }) {
  const products = await prisma.product.findMany({
    where: { active: true, categories: { some: { category: inCategory(page.slug) } } },
    include: PRODUCT_INCLUDE,
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  const related = page.related.map((slug) => categories.find((c) => c.slug === slug)).filter(Boolean);
  return {
    title: page.title,
    description: page.description,
    image: products.map((product) => selectPrimaryImage(product.assets)?.url).find(Boolean),
    jsonLd: [
      breadcrumbLd(site, [["Home", "/"], ["Products", "/products"], [page.label, page.path]]),
      faqLd(page.faqs),
    ],
    body:
      `<h1>${esc(page.h1)}</h1><p>${esc(page.intro)}</p>${list(products.map(productLine))}` +
      page.guide.map((g) => `<h2>${esc(g.heading)}</h2><p>${esc(g.body)}</p>`).join("") +
      faqHtml(page.faqs) +
      list(related.map((r) => link(r.path, r.label))),
  };
}

function guidePage(guide, { site, categories }) {
  return {
    title: guide.title,
    description: guide.description,
    jsonLd: [
      breadcrumbLd(site, [["Home", "/"], [guide.h1, guide.path]]),
      faqLd(guide.faqs),
      ...(guide.localBusiness ? [businessLd(site)] : []),
    ],
    body:
      `<h1>${esc(guide.h1)}</h1><p>${esc(guide.intro)}</p>` +
      guide.sections
        .map((s) => `<h2>${esc(s.heading)}</h2>${s.items ? list(s.items.map(esc)) : `<p>${esc(s.body)}</p>`}`)
        .join("") +
      faqHtml(guide.faqs) +
      list(guide.links.map((slug) => categories.find((c) => c.slug === slug)).filter(Boolean).map((c) => link(c.path, c.label))),
  };
}

async function staticPage(pathname, content) {
  const page = content.pages[pathname];
  const heading = page.title.split(" | ")[0];
  let extra = "";
  if (pathname === "/" || pathname === "/products") {
    extra = `<h2>Categories</h2>${list(content.categories.map((c) => link(c.path, c.label)))}`;
  }
  if (pathname === "/products") {
    const products = await prisma.product.findMany({
      where: { active: true },
      include: PRODUCT_INCLUDE,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    extra += `<h2>All products</h2>${list(products.map(productLine))}`;
  }
  if (pathname === "/" || pathname === "/solutions") {
    const solutions = await prisma.solution.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
    extra += `<h2>Solutions</h2>${list(solutions.map((s) => link(`/solutions/${s.slug}`, s.name)))}`;
  }
  if (pathname === "/") {
    extra += faqHtml(content.homeFaqs) + list(content.guides.map((g) => link(g.path, g.h1)));
  }
  return {
    title: page.title,
    description: page.description,
    jsonLd:
      pathname === "/"
        ? [businessLd(content.site), faqLd(content.homeFaqs)]
        : pathname === "/contact" || pathname === "/about"
          ? [businessLd(content.site)]
          : [],
    body: `<h1>${esc(heading)}</h1><p>${esc(page.description)}</p>${extra}`,
  };
}

async function resolvePage(pathname, content) {
  if (Object.hasOwn(content.pages, pathname)) return staticPage(pathname, content);
  const category = content.categories.find((page) => page.path === pathname);
  if (category) return categoryPage(category, content);
  const guide = content.guides.find((page) => page.path === pathname);
  if (guide) return guidePage(guide, content);
  const [, section, slug, ...rest] = pathname.split("/");
  if (!rest.length && SLUG_RE.test(slug || "")) {
    if (section === "products") return productPage(slug, content);
    if (section === "solutions") return solutionPage(slug, content);
  }
  return null;
}

/** Pure: puts one resolved page into the built index.html. */
function applyToTemplate(template, site, pathname, page) {
  const url = `${site.url}${pathname}`;
  const image = page.image || `${site.url}${site.defaultImage}`;
  const metas = [
    ["name", "description", page.description],
    ["property", "og:site_name", site.name],
    ["property", "og:title", page.title],
    ["property", "og:description", page.description],
    ["property", "og:type", page.ogType || "website"],
    ["property", "og:url", url],
    ["property", "og:image", image],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", page.title],
    ["name", "twitter:description", page.description],
    ["name", "twitter:image", image],
    ["name", "robots", page.noindex ? "noindex, nofollow" : null],
  ];
  const head = [
    `<title>${esc(page.title)}</title>`,
    ...metas.filter(([, , value]) => value).map(([attr, key, value]) => `<meta ${attr}="${key}" content="${esc(value)}">`),
    page.noindex ? "" : `<link rel="canonical" href="${esc(url)}">`,
    ...(page.jsonLd || []).filter(Boolean).map((data) => jsonLdTag(data)),
  ].join("\n    ");
  const body = page.body
    ? `<main style="max-width:1080px;margin:0 auto;padding:32px 20px;line-height:1.6">${page.body}</main>`
    : "";

  // Replacement functions, not strings: catalogue text may contain "$&".
  return template
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/?>/, "")
    .replace("</head>", () => `  ${head}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}

let templateCache = null;

/** Re-reads the build when it changes, so deploying the frontend needs no backend restart. */
async function loadTemplate(distDir) {
  const indexPath = path.join(distDir, "index.html");
  const { mtimeMs } = await fs.stat(indexPath);
  if (templateCache?.key !== `${indexPath}:${mtimeMs}`) {
    const [html, content] = await Promise.all([
      fs.readFile(indexPath, "utf8"),
      fs.readFile(path.join(distDir, "seo-content.json"), "utf8"),
    ]);
    templateCache = { key: `${indexPath}:${mtimeMs}`, html, content: JSON.parse(content) };
  }
  return templateCache;
}

async function renderPage(rawPath, distDir) {
  const { html, content } = await loadTemplate(distDir);
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") || "/" : "/";

  if (PRIVATE_RE.test(pathname)) {
    return {
      status: 200,
      html: applyToTemplate(html, content.site, pathname, { title: content.site.name, noindex: true }),
    };
  }

  const page = await resolvePage(pathname, content);
  if (!page) {
    return {
      status: 404,
      html: applyToTemplate(html, content.site, pathname, {
        title: `Page not found | ${content.site.name}`,
        noindex: true,
        body: `<h1>Page not found</h1><p>${link("/products", "Browse products")}</p>`,
      }),
    };
  }
  return { status: 200, html: applyToTemplate(html, content.site, pathname, page) };
}

module.exports = { renderPage, applyToTemplate, productLd, resolvePage, loadTemplate };
