import test from "node:test";
import assert from "node:assert/strict";
import {
  cartCount,
  inventoryCount,
  invoiceCount,
  indiaDate,
} from "../src/utils/dashboardCounts.mjs";
test("cart counts distinct lines, not summed quantities", () =>
  assert.equal(
    cartCount({
      cart: { lines: [{ quantityMilli: 3000 }, { quantityMilli: 500 }] },
    }),
    2,
  ));
test("valid empty counts stay zero", () => {
  assert.equal(cartCount({ cart: { lines: [] } }), 0);
  assert.equal(inventoryCount({ stats: { active: 0 } }), 0);
  assert.equal(invoiceCount({ total: 0 }), 0);
});
test("invoice count uses total across pages", () =>
  assert.equal(invoiceCount({ total: 52, invoices: Array(20) }), 52));
test("inventory uses active product count", () =>
  assert.equal(inventoryCount({ stats: { active: 7, low: 2 } }), 7));
test("missing and invalid values fail rather than pretending zero", () => {
  for (const data of [{}, { total: -1 }, { total: "3" }, { total: 1.5 }])
    assert.throws(() => invoiceCount(data));
  assert.throws(() => cartCount({}));
  assert.throws(() => inventoryCount({}));
});
test("India local day changes at 18:30 UTC", () => {
  assert.equal(indiaDate(new Date("2026-12-12T18:29:59Z")), "2026-12-12");
  assert.equal(indiaDate(new Date("2026-12-12T18:30:00Z")), "2026-12-13");
});
