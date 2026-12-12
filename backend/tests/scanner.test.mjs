import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBarcode, createScanGate } from "../../frontend/src/utils/scanner.mjs";
test("leading zero preserved", () =>
  assert.equal(normalizeBarcode(" 00123456789 "), "00123456789"));
test("internal code accepted", () =>
  assert.equal(normalizeBarcode("BF-A82F91C7"), "BF-A82F91C7"));
test("invalid characters and long values rejected", () => {
  for (const v of ["", "a/b", "https://example.com", "x".repeat(65), null, 123])
    assert.equal(normalizeBarcode(v), null);
});
test("gate blocks repeat until explicitly reset", () => {
  const g = createScanGate();
  assert.equal(g.take(), true);
  assert.equal(g.take(), false);
  g.reset();
  assert.equal(g.take(), true);
});

