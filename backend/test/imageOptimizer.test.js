const test = require("node:test");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const { optimizeCatalogImage, prepareCatalogUpload, MAX_EDGE } = require("../src/services/imageOptimizer");

const noise = (width, height) =>
  sharp({ create: { width, height, channels: 3, background: "#fff", noise: { type: "gaussian", mean: 128, sigma: 30 } } })
    .png()
    .toBuffer();

test("optimizeCatalogImage: shrinks to WebP and keeps the aspect ratio", async () => {
  const buffer = await noise(2000, 1000);
  const result = await optimizeCatalogImage({ buffer, mimeType: "image/png" });
  const meta = await sharp(result.buffer).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(meta.width, MAX_EDGE);
  assert.equal(meta.height, MAX_EDGE / 2);
  assert.ok(result.buffer.length < buffer.length);
});

test("prepareCatalogUpload: file extension follows the new format", async () => {
  const image = await prepareCatalogUpload({ buffer: await noise(400, 400), originalname: "Polo.front.PNG" }, "image/png");
  assert.equal(image.fileName, "Polo.front.webp");
  assert.equal(image.contentType, "image/webp");
});

test("optimizeCatalogImage: rejects a corrupt image", async () => {
  await assert.rejects(optimizeCatalogImage({ buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2]), mimeType: "image/png" }));
});
