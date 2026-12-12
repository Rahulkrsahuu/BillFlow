const test = require("node:test");
const assert = require("node:assert/strict");
const {
  quote,
  payments,
  customer,
  fiscalYear,
  invoiceNumber,
} = require("../utils/billing");
const p = {
  _id: "p1",
  name: "Item",
  barcode: "0001",
  sku: "SKU1",
  unit: "pcs",
  sellingPricePaise: 11800,
  taxRateBp: 1800,
  stockMilli: 5000,
  isActive: true,
};
const cart = {
  _id: "c1",
  revision: 2,
  lines: [{ productId: "p1", name: "Item", quantityMilli: 1000 }],
};
const store = {
  _id: "s1",
  updatedAt: "2026-12-12",
  taxSettings: {
    registrationType: "regular",
    gstin: "09ABCDE1234F1Z5",
    pricingType: "inclusive",
  },
  invoiceSettings: { roundOff: false },
};
const q = (input = {}, s = store, c = cart, products = [p]) =>
  quote(c, products, s, { revision: 2, ...input });
test("inclusive GST splits and preserves gross", () => {
  const x = q();
  assert.equal(x.taxablePaise, 10000);
  assert.equal(x.cgstPaise, 900);
  assert.equal(x.sgstPaise, 900);
  assert.equal(x.totalPaise, 11800);
});
test("exclusive GST and interstate supply", () => {
  const x = q(
    { placeOfSupply: "07" },
    {
      ...store,
      taxSettings: { ...store.taxSettings, pricingType: "exclusive" },
    },
  );
  assert.equal(x.igstPaise, 2124);
  assert.equal(x.totalPaise, 13924);
  assert.equal(x.cgstPaise, 0);
});
test("UTGST for Chandigarh", () => {
  const x = q(
    {},
    {
      ...store,
      taxSettings: { ...store.taxSettings, gstin: "04ABCDE1234F1Z5" },
    },
  );
  assert.equal(x.utgstPaise, 900);
  assert.equal(x.sgstPaise, 0);
});
test("non-GST and composition do not collect GST", () => {
  for (const registrationType of ["none", "composition"]) {
    const x = q(
      {},
      { ...store, taxSettings: { registrationType, pricingType: "exclusive" } },
    );
    assert.equal(x.taxPaise, 0);
    assert.equal(x.totalPaise, 11800);
  }
});
test("discount before inclusive GST, allocation exact", () => {
  const x = q(
    { billDiscountPaise: 117, lineDiscounts: { p1: 1 } },
    store,
    {
      ...cart,
      lines: [
        ...cart.lines,
        { productId: "p2", name: "Item2", quantityMilli: 1000 },
      ],
    },
    [p, { ...p, _id: "p2" }],
  );
  assert.equal(x.discountPaise, 118);
  assert.equal(x.totalPaise, 23482);
  assert.equal(
    x.lines.reduce((s, l) => s + l.billDiscountPaise, 0),
    117,
  );
  assert.equal(x.taxablePaise + x.taxPaise, x.totalPaise);
});
test("fractional quantity exact", () => {
  const x = q(
    {},
    store,
    { ...cart, lines: [{ productId: "p1", quantityMilli: 1250 }] },
    [{ ...p, unit: "kg", sellingPricePaise: 8000 }],
  );
  assert.equal(x.subtotalPaise, 10000);
});
test("round-off preserved as separate value", () => {
  const x = q({}, { ...store, invoiceSettings: { roundOff: true } }, cart, [
    { ...p, sellingPricePaise: 11851 },
  ]);
  assert.equal(x.totalPaise, 11900);
  assert.equal(x.roundOffPaise, 49);
});
test("stale cart, stock and excessive discounts rejected", () => {
  assert.throws(() => q({ revision: 1 }), /Cart changed/);
  assert.throws(() => q({}, store, cart, [{ ...p, stockMilli: 0 }]), /stock/);
  assert.throws(() => q({ billDiscountPaise: 11801 }), /exceeds/);
  assert.throws(() => q({ lineDiscounts: { p1: 11801 } }), /exceeds/);
});
test("quote changes with product price and settings", () => {
  assert.notEqual(
    q().quoteToken,
    q({}, store, cart, [{ ...p, sellingPricePaise: 12000 }]).quoteToken,
  );
  assert.notEqual(
    q().quoteToken,
    q({}, { ...store, updatedAt: "later" }).quoteToken,
  );
});
test("split payment and cash change", () => {
  const x = payments(
    [
      { method: "cash", amountPaise: 5000, tenderedPaise: 6000 },
      { method: "upi", amountPaise: 6800 },
    ],
    11800,
    { cash: true, upi: true },
  );
  assert.equal(x[0].changePaise, 1000);
});
test("payment mismatch, disabled, duplicate, short cash rejected", () => {
  assert.throws(
    () => payments([{ method: "cash", amountPaise: 1 }], 100),
    /equal/,
  );
  assert.throws(
    () =>
      payments([{ method: "card", amountPaise: 100 }], 100, { card: false }),
    /unavailable/,
  );
  assert.throws(
    () =>
      payments(
        [
          { method: "cash", amountPaise: 50 },
          { method: "cash", amountPaise: 50 },
        ],
        100,
      ),
    /duplicated/,
  );
  assert.throws(
    () =>
      payments([{ method: "cash", amountPaise: 100, tenderedPaise: 50 }], 100),
    /insufficient/,
  );
});
test("zero total allows no payment", () =>
  assert.deepEqual(payments([], 0, {}), []));
test("customer format and IST financial year", () => {
  assert.throws(() => customer({ gstin: "wrong" }), /GSTIN/);
  assert.equal(fiscalYear(new Date("2026-03-31T18:29:59Z")), 2025);
  assert.equal(fiscalYear(new Date("2026-03-31T18:30:00Z")), 2026);
  assert.equal(invoiceNumber("INV", 2026, 1), "INV/26/0001");
  assert.throws(() => invoiceNumber("ABCDEFGH", 2026, 10000), /exhausted/);
});
