/**
 * SEO + landing-page content. `seo.json` is the single source for page
 * titles, descriptions, category pages, guides and FAQs. vite.config.js also
 * copies it into dist/ so the backend page renderer
 * (backend/src/services/pageRenderer.js) serves exactly the same words.
 */
import seo from "./seo.json";

export const { site, pages, categories: categoryPages, guides, homeFaqs } = seo;

const pageBySlug = new Map(categoryPages.map((page) => [page.slug, page]));

export function getCategoryPage(slug) {
  return pageBySlug.get(slug) || null;
}

/** URL for a category. One without its own landing page yet still gets a working, shareable filter link. */
export function categoryPath(slug) {
  if (!slug) return "/products";
  return pageBySlug.get(slug)?.path || `/products?category=${encodeURIComponent(slug)}`;
}
