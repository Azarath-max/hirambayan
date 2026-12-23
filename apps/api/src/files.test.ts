import test from "node:test";
import assert from "node:assert/strict";
import { detectImageMime, isAllowedMediaUrl } from "./files.js";

test("detectImageMime recognizes common image signatures", () => {
  assert.equal(detectImageMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(detectImageMime(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectImageMime(Buffer.from("RIFFxxxxWEBP", "ascii")), "image/webp");
  assert.equal(detectImageMime(Buffer.from("0000ftypheic", "ascii")), "image/heic");
});

test("detectImageMime rejects non-images and mismatches", () => {
  assert.equal(detectImageMime(Buffer.from("<svg xmlns=...>")), null);
  assert.equal(detectImageMime(Buffer.from("not an image")), null);
});

test("isAllowedMediaUrl only allows http(s) or local uploads paths", () => {
  assert.equal(isAllowedMediaUrl("https://res.cloudinary.com/demo/image/upload/a.jpg"), true);
  assert.equal(isAllowedMediaUrl("/uploads/abc.png"), true);
  assert.equal(isAllowedMediaUrl("javascript:alert(1)"), false);
  assert.equal(isAllowedMediaUrl("data:image/png;base64,abc"), false);
});
