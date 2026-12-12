const test = require("node:test"),
  assert = require("node:assert/strict");
const { filters, summary, detail, idPattern } = require("../utils/invoiceRead");
test("store scope and literal search", () => {
  const { filter } = filters("store1", { search: "a.*" });
  assert.equal(filter.storeId, "store1");
  assert.ok(filter.$or[0].number.test("a.*"));
  assert.ok(!filter.$or[0].number.test("abc"));
});
test("IST date bounds", () => {
  const { filter } = filters("s", { from: "2026-12-12", to: "2026-12-12" });
  assert.equal(filter.issuedAt.$gte.toISOString(), "2026-12-11T18:30:00.000Z");
  assert.equal(filter.issuedAt.$lt.toISOString(), "2026-12-12T18:30:00.000Z");
});
test("bad date and range rejected", () => {
  for (const q of [
    { from: "2026-02-30" },
    { from: "2026-12-12", to: "2026-12-11" },
    { page: "0" },
    { search: ["a"] },
    { type: "bad" },
  ])
    assert.throws(() => filters("s", q));
});
test("detail omits secrets and uses snapshot", () => {
  const i = {
    _id: "id",
    storeId: "s",
    requestHash: "secret",
    business: {
      name: "Old name",
      paymentSettings: { accountNumber: "secret" },
      invoiceSettings: { template: "modern" },
    },
    billing: {
      totalPaise: 100,
      quoteToken: "secret",
      lines: [{ name: "item", productId: "hidden", totalPaise: 100 }],
    },
    customer: { name: "Buyer" },
    payments: [{ method: "cash", amountPaise: 100 }],
  };
  const out = detail(i);
  assert.equal(out.business.name, "Old name");
  assert.equal(out.billing.lines[0].totalPaise, 100);
  assert.ok(!JSON.stringify(out).includes("secret"));
  assert.ok(!("storeId" in out));
  assert.ok(!("lines" in summary(i)));
});
test("valid id syntax", () => {
  assert.ok(idPattern.test("12345678901234567890abcd"));
  assert.ok(!idPattern.test("bad"));
});
