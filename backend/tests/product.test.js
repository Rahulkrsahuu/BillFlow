const test = require("node:test");
const assert = require("node:assert/strict");
const {
  productInput,
  adjustment,
  qty,
  escapeRegex,
} = require("../validators/product");
const sample = {
  name: "Milk",
  unit: "pcs",
  sellingPrice: "30.25",
  stock: "10",
  barcode: "000123",
  sku: "milk-1",
  taxRate: "5",
};
test("exact paise, barcode leading zeros and stock", () => {
  const p = productInput(sample, true);
  assert.equal(p.sellingPricePaise, 3025);
  assert.equal(p.stockMilli, 10000);
  assert.equal(p.barcode, "000123");
  assert.equal(p.sku, "MILK-1");
  assert.equal(p.taxRateBp, 500);
});
test("generated SKU and barcode", () => {
  const p = productInput({ ...sample, barcode: "", sku: "" }, true);
  assert.match(p.barcode, /^BF-[A-F0-9]{18}$/);
  assert.match(p.sku, /^SKU-/);
});
test("quantity precision and whole units", () => {
  assert.equal(qty("1.125", "kg"), 1125);
  assert.throws(() => qty("1.125", "pcs"));
  assert.throws(() => qty("1.1234", "kg"));
});
test("reject invalid prices and rates", () => {
  for (const b of [
    { sellingPrice: "-1" },
    { sellingPrice: "1.001" },
    { taxRate: "101" },
    { sellingPrice: "" },
    { sellingPrice: null },
  ])
    assert.throws(() => productInput({ ...sample, ...b }, true));
});
test("adjustment sign and validation", () => {
  assert.equal(
    adjustment({ direction: "out", quantity: "2", reason: "Damage" }, "pcs")
      .deltaMilli,
    -2000,
  );
  assert.throws(() =>
    adjustment({ direction: "in", quantity: "0", reason: "x" }, "pcs"),
  );
});
test("expiry date validation", () => {
  assert.throws(() => productInput({ ...sample, expiry: "2026-02-30" }, true));
  assert.equal(
    productInput({ ...sample, expiry: "2028-02-29" }, true).expiry,
    "2028-02-29",
  );
});
test("edit cannot modify stock directly", () => {
  assert.equal(productInput(sample, false).stockMilli, undefined);
});
test("literal regex search", () => {
  assert.equal(new RegExp(escapeRegex("a.*[b]")).test("a.*[b]"), true);
  assert.equal(new RegExp(escapeRegex("a.*[b]")).test("axb"), false);
});
