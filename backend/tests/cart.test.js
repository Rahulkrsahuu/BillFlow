const test = require("node:test");
const assert = require("node:assert/strict");
const { operation, apply, subtotal, lineTotal } = require("../utils/cart");
const p = {
  _id: "a".repeat(24),
  name: "Milk",
  barcode: "001",
  unit: "pcs",
  sellingPricePaise: 3000,
  taxRateBp: 0,
  stockMilli: 5000,
  isActive: true,
};
const add = {
  action: "add",
  productId: p._id,
  quantityMilli: 1000,
  operationId: "12345678-1234-1234-1234-123456789012",
};
test("add increments same item", () => {
  const x = apply(apply([], add, p), add, p);
  assert.equal(x.length, 1);
  assert.equal(x[0].quantityMilli, 2000);
  assert.equal(subtotal(x), 6000);
});
test("server price used", () =>
  assert.equal(
    apply([], { ...add, sellingPricePaise: 1 }, p)[0].sellingPricePaise,
    3000,
  ));
test("stock limit", () =>
  assert.throws(
    () => apply([], { ...add, quantityMilli: 6000 }, p),
    /Insufficient stock/,
  ));
test("whole units", () =>
  assert.throws(
    () => apply([], { ...add, quantityMilli: 500 }, p),
    /Whole units/,
  ));
test("fractional units round to nearest paise", () =>
  assert.equal(
    lineTotal(
      apply(
        [],
        { ...add, quantityMilli: 125 },
        { ...p, unit: "kg", sellingPricePaise: 101 },
      )[0],
    ),
    13,
  ));
test("remove and clear", () => {
  const l = apply([], add, p);
  assert.deepEqual(apply(l, { ...add, action: "remove" }), []);
  assert.deepEqual(apply(l, { action: "clear" }), []);
});
test("reject bad request and missing revision", () => {
  assert.throws(() => operation({ ...add, quantityMilli: -1 }));
  assert.throws(() => operation({ ...add, action: "set" }));
  assert.equal(operation(add), add);
});
test("archived product rejected", () =>
  assert.throws(
    () => apply([], add, { ...p, isActive: false }),
    /unavailable/,
  ));
