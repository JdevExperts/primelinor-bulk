import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { pages, site } from "../../content";

// Production always names the one real domain, so a www or admin copy of a
// page still points search engines at the original.
const ORIGIN = import.meta.env.PROD ? site.url : window.location.origin;

/**
 * Per-route document <head> metadata for this client-rendered SPA (Phase
 * 6B §30/§31/§33) — title, meta description, canonical, Open Graph and
 * Twitter Card tags, plus an explicit noindex escape hatch for
 * customer-private (quote token) and workflow-only (Studio) routes.
 *
 * No dependency added (no react-helmet-async) — every tag is upserted
 * directly into document.head (reusing the tags the server already sent), matching
 * this codebase's existing `useEffect(() => { document.title = ... })`
 * convention (already used by every page) rather than introducing a new
 * pattern. `title`/`description` default to this path's entry in
 * content/seo.json. `ogImage` should be an absolute URL; pages without
 * their own photo use the site-wide share image.
 */
function upsertMeta(attr, key, content) {
  if (!content) return;
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    tag.setAttribute("data-seo", "true");
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function upsertLink(rel, href) {
  if (!href) return;
  let tag = document.head.querySelector(`link[rel="${rel}"]`);
  if (!tag) {
    tag = document.createElement("link");
    tag.setAttribute("rel", rel);
    tag.setAttribute("data-seo", "true");
    document.head.appendChild(tag);
  }
  tag.setAttribute("href", href);
}

function removeMeta(attr, key) {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

export default function Seo({
  title: titleProp,
  description: descriptionProp,
  ogType = "website",
  ogImage,
  noindex = false,
}) {
  const { pathname } = useLocation();
  const title = titleProp || pages[pathname]?.title;
  const description = descriptionProp || pages[pathname]?.description;

  useEffect(() => {
    if (title) document.title = title;

    const canonicalUrl = `${ORIGIN}${pathname}`;
    upsertLink("canonical", canonicalUrl);

    upsertMeta("name", "description", description);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:type", ogType);
    upsertMeta("property", "og:url", canonicalUrl);
    const image = ogImage || `${ORIGIN}${site.defaultImage}`;
    upsertMeta("property", "og:image", image);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:image", image);
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);

    if (noindex) {
      upsertMeta("name", "robots", "noindex, nofollow");
    } else {
      removeMeta("name", "robots");
    }
  }, [title, description, ogType, ogImage, noindex, pathname]);

  return null;
}
