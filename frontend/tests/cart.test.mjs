import test from "node:test";
import assert from "node:assert/strict";
import { quantityMilli, newer } from "../src/utils/cart.mjs";
test("exact fractional quantity", () =>
  assert.equal(quantityMilli("1.125"), 1125));
test("invalid quantity rejected", () => {
  for (const v of ["0", "-1", "1.1234", "1e3", ""])
    assert.throws(() => quantityMilli(v));
});
test("stale response ignored", () => {
  const a = { id: "x", revision: 3 };
  assert.equal(newer(a, { id: "x", revision: 2 }), a);
  assert.equal(newer(a, { id: "x", revision: 4 }).revision, 4);
});
