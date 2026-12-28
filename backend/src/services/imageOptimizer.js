/**
 * Shrinks catalogue images before they are stored. Admin uploads are often
 * 1-4 MB PNGs shown at about 400px, which made the homepage tens of MB.
 * Aspect ratio is kept, so Studio placement zones (percentages) still line up.
 */
const sharp = require("sharp");

const MAX_EDGE = 1400;
const QUALITY = 82;

async function optimizeCatalogImage({ buffer, mimeType }) {
  const output = await sharp(buffer)
    .rotate() // apply the camera's orientation before metadata is dropped
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer();
  // An already-tiny original can beat the re-encode; keep whichever is smaller.
  if (output.length >= buffer.length) return { buffer, mimeType, changed: false };
  return { buffer: output, mimeType: "image/webp", changed: true };
}

function withExtensionFor(fileName, mimeType) {
  return mimeType === "image/webp" ? `${(fileName || "image").replace(/\.[^.]+$/, "")}.webp` : fileName;
}

/** Validated upload in, `{ buffer, contentType, fileName }` ready to store out. */
async function prepareCatalogUpload(file, mimeType) {
  const image = await optimizeCatalogImage({ buffer: file.buffer, mimeType });
  return {
    buffer: image.buffer,
    contentType: image.mimeType,
    fileName: withExtensionFor(file.originalname, image.mimeType),
  };
}

module.exports = { optimizeCatalogImage, prepareCatalogUpload, withExtensionFor, MAX_EDGE };
