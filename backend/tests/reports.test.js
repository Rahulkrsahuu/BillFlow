const test = require("node:test"),
  a = require("node:assert/strict");
const {
  range,
  collector,
  snapshotCosts,
  multiply,
} = require("../utils/reports");
const r = () => range({ from: "2026-12-01", to: "2026-12-02" });
const fixture = (cost = true) => ({
  issuedAt: "2026-12-01T19:00:00Z",
  documentType: "tax-invoice",
  creditPaise: 6000,
  payments: [
    {
      method: "cash",
      amountPaise: 5800,
      tenderedPaise: 10000,
      changePaise: 4200,
    },
  ],
  billing: {
    totalPaise: 11800,
    taxablePaise: 10000,
    discountPaise: 0,
    taxPaise: 1800,
    cgstPaise: 900,
    sgstPaise: 900,
    roundOffPaise: 0,
    placeOfSupply: "09",
    lines: [
      {
        productId: "p",
        name: "Rice",
        unit: "kg",
        quantityMilli: 1500,
        taxablePaise: 10000,
        taxPaise: 1800,
        cgstPaise: 900,
        sgstPaise: 900,
        hsn: "1006",
        taxRateBp: 1800,
        ...(cost ? { costPaise: 6000 } : {}),
      },
    ],
  },
});
test("IST day range and midnight boundaries", () => {
  const x = r();
  a.equal(x.start.toISOString(), "2026-11-30T18:30:00.000Z");
  a.equal(x.end.toISOString(), "2026-12-02T18:30:00.000Z");
  const c = collector(x);
  c.invoice(fixture());
  a.equal(c.result().daily[1].orders, 1);
  a.equal(c.result().daily[0].orders, 0);
});
test("date validation rejects impossible and oversized dates", () => {
  for (const q of [
    { from: "2026-02-30", to: "2026-03-01" },
    { from: "2026-12-02", to: "2026-12-01" },
    { from: "2024-01-01", to: "2026-12-01" },
  ])
    a.throws(() => range(q));
});
test("sales, credit, repayments and change do not double count", () => {
  const c = collector(r());
  c.invoice(fixture());
  c.repayment({
    createdAt: "2026-12-02T00:00:00Z",
    amountPaise: 2000,
    payment: { method: "upi" },
  });
  const d = c.result();
  a.equal(d.totals.salesPaise, 11800);
  a.equal(d.totals.paidPaise, 5800);
  a.equal(d.totals.creditPaise, 6000);
  a.equal(d.totals.collectionsPaise, 7800);
  a.equal(d.repayments.upi, 2000);
});
test("GST and item group uses saved values", () => {
  const c = collector(r());
  c.invoice(fixture());
  const d = c.result();
  a.equal(d.gst[0].taxPaise, 1800);
  a.equal(d.gst[0].cgstPaise, 900);
  a.equal(d.products[0].quantityMilli, 1500);
  a.equal(d.products[0].netPaise, 10000);
});
test("legacy unknown costs are excluded and zero cost valid", () => {
  const c = collector(r());
  c.invoice(fixture(false));
  a.equal(c.result().totals.knownGrossProfitPaise, null);
  c.invoice(fixture());
  a.equal(c.result().totals.knownGrossProfitPaise, 4000);
  a.equal(c.result().totals.unknownLines, 1);
  const s = snapshotCosts({ lines: [{ productId: "p", quantityMilli: 500 }] }, [
    { _id: "p", purchasePricePaise: 0 },
  ]);
  a.equal(s.lines[0].costPaise, 0);
});
test("snapshot costs immutable and integer rounded", () => {
  const b = { lines: [{ productId: "p", quantityMilli: 1500 }] };
  const s = snapshotCosts(b, [{ _id: "p", purchasePricePaise: 101 }]);
  a.equal(s.lines[0].costPaise, 152);
  a.equal(b.lines[0].costPaise, undefined);
  a.equal(multiply(101, 500), 51);
});
test("current stock and customer balances independent of period", () => {
  const c = collector(r());
  c.product({
    stockMilli: 1500,
    lowStockMilli: 2000,
    purchasePricePaise: 100,
    sellingPricePaise: 200,
  });
  c.customer({ balancePaise: 300 });
  a.equal(c.result().inventory.costValuePaise, 150);
  a.equal(c.result().inventory.lowStock, 1);
  a.equal(c.result().customers.outstandingPaise, 300);
});
test("invalid payment reconciliation rejects rather than misleading totals", () => {
  const c = collector(r()),
    i = fixture();
  i.creditPaise = 0;
  a.throws(() => c.invoice(i), /reconcile/);
});
test("empty periods return zero totals and no profit", () => {
  const d = collector(r()).result();
  a.equal(d.totals.salesPaise, 0);
  a.equal(d.daily.length, 2);
  a.equal(d.totals.knownGrossProfitPaise, null);
});
