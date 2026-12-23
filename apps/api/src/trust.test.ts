import test from "node:test";
import assert from "node:assert/strict";
import { clampTrust, LOW_TRUST_THRESHOLD, NEW_ACCOUNT_TRUST } from "./trust.js";

test("clampTrust keeps scores in 0..100", () => {
  assert.equal(clampTrust(100, -15), 85);
  assert.equal(clampTrust(10, -50), 0);
  assert.equal(clampTrust(95, 10), 100);
  assert.equal(clampTrust(60, 10), 70);
});

test("new accounts start below gold and low-trust threshold matches app warnings", () => {
  assert.ok(NEW_ACCOUNT_TRUST < LOW_TRUST_THRESHOLD);
  assert.equal(LOW_TRUST_THRESHOLD, 70);
});
