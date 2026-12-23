import test from "node:test";
import assert from "node:assert/strict";
import { isValidCategory, normalizeCategory } from "./categories.js";

test("normalizeCategory trims and lowercases", () => {
  assert.equal(normalizeCategory("  Plumbing "), "plumbing");
});

test("isValidCategory accepts known categories case-insensitively", () => {
  assert.equal(isValidCategory("plumbing"), true);
  assert.equal(isValidCategory("ELECTRICAL"), true);
  assert.equal(isValidCategory("unknown"), false);
});
