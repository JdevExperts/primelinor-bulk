const express = require("express");
const { renderPage } = require("../services/pageRenderer");
const { logSafeError } = require("../utils/safeLog");

const CACHE_MS = 60 * 1000;
const CACHE_MAX = 500;
const cache = new Map();

/**
 * Nginx proxies public page requests here as /__render/<path>. Any failure
 * answers 503, which Nginx turns into the plain index.html, so the site
 * keeps working as a normal client-rendered app if this is unavailable.
 */
const router = express.Router();

router.get(/.*/, async (req, res) => {
  const distDir = process.env.FRONTEND_DIST_DIR?.trim();
  if (!distDir) return res.status(503).type("text").send("Page rendering is not configured");

  try {
    const hit = cache.get(req.path);
    let result = hit && hit.expires > Date.now() ? hit.result : null;
    if (!result) {
      result = await renderPage(req.path, distDir);
      // Only real pages are cached, so random URLs can't fill the cache.
      if (result.status === 200) {
        if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
        cache.set(req.path, { result, expires: Date.now() + CACHE_MS });
      }
    }
    res.status(result.status).set("Cache-Control", "no-cache").type("html").send(result.html);
  } catch (err) {
    logSafeError(err, { label: "page-render", method: req.method, path: req.path });
    res.status(503).type("text").send("Page rendering is unavailable");
  }
});

module.exports = router;
