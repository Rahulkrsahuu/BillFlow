const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  profile,
  salePayment,
  repayment,
  nextBalance,
  page,
} = require("../utils/credit");
const { detail } = require("../utils/invoiceRead");
const id = "0123456789abcdef01234567";
test("valid customer normalization and required fields", () => {
  assert.equal(
    profile({ name: "A", phone: "+91 98765 43210" }).phoneKey,
    "9876543210",
  );
  assert.throws(() => profile({ name: "", phone: "9876543210" }));
  assert.throws(() => profile({ name: "A", phone: "123" }));
});
test("full credit requires saved customer", () => {
  assert.throws(() => salePayment({ creditPaise: 100, payments: [] }, 100, {}));
  assert.deepEqual(
    salePayment({ customerId: id, creditPaise: 100, payments: [] }, 100, {}),
    { credit: 100, paid: 0, payments: [] },
  );
});
test("partial credit and cash change", () => {
  const x = salePayment(
    {
      customerId: id,
      creditPaise: 30,
      payments: [{ method: "cash", amountPaise: 70, tenderedPaise: 90 }],
    },
    100,
    {},
  );
  assert.equal(x.payments[0].changePaise, 20);
  assert.equal(x.paid, 70);
});
test("legacy paid checkout and invalid credit", () => {
  assert.equal(
    salePayment({ payments: [{ method: "cash", amountPaise: 100 }] }, 100, {})
      .credit,
    0,
  );
  for (const n of [-1, 1.5, 101])
    assert.throws(() =>
      salePayment({ customerId: id, creditPaise: n, payments: [] }, 100, {}),
    );
  assert.throws(() =>
    salePayment({ customerId: id, creditPaise: 30, payments: [] }, 100, {}),
  );
});
test("repayment respects balance and payment method", () => {
  assert.equal(
    repayment({ amountPaise: 30, method: "upi" }, 100, {}).amountPaise,
    30,
  );
  for (const n of [0, -1, 101])
    assert.throws(() => repayment({ amountPaise: n, method: "cash" }, 100, {}));
  assert.throws(() =>
    repayment({ amountPaise: 10, method: "card" }, 100, { card: false }),
  );
});
test("ledger balance never becomes negative or exceeds limit", () => {
  assert.equal(nextBalance(100, -30), 70);
  assert.equal(nextBalance(70, -70), 0);
  assert.throws(() => nextBalance(0, -1));
  assert.throws(() => nextBalance(1e12, 1));
});
test("invoice records original credit without exposing customer ID", () => {
  const i = detail({
    _id: id,
    creditPaise: 30,
    customerId: id,
    billing: { totalPaise: 100 },
  });
  assert.equal(i.creditPaise, 30);
  assert.ok(!("customerId" in i));
  assert.equal(detail({ _id: id }).creditPaise, 0);
});
test("pagination validated", () => {
  assert.equal(page("2"), 2);
  assert.throws(() => page("0"));
});
