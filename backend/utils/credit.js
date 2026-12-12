const { customer, fail, payments } = require("./billing");
const MAX = 1e12;
const idPattern = /^[a-f0-9]{24}$/i,
  uuidPattern =
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function amount(v) {
  if (!Number.isSafeInteger(v) || v < 0 || v > MAX) fail("Invalid amount");
  return v;
}
function profile(v) {
  const c = customer(v);
  if (!c.name) fail("Customer name is required");
  if (
    !/^[+\d][\d ()-]{6,24}$/.test(c.phone) ||
    c.phone.replace(/\D/g, "").length < 7 ||
    c.phone.replace(/\D/g, "").length > 15
  )
    fail("Enter a valid customer phone number");
  if (c.gstin && !c.address) fail("Billing address is required for GSTIN");
  let phoneKey = c.phone.replace(/\D/g, "");
  if (phoneKey.length === 12 && phoneKey.startsWith("91"))
    phoneKey = phoneKey.slice(2);
  return { ...c, phoneKey };
}
function salePayment(input, total, settings) {
  const credit = amount(input.creditPaise ?? 0);
  if (credit > total) fail("Credit exceeds total");
  if (
    input.customerId != null &&
    input.customerId !== "" &&
    (typeof input.customerId !== "string" || !idPattern.test(input.customerId))
  )
    fail("Invalid customer");
  if (credit && !input.customerId)
    fail("Select a saved customer for credit sale");
  return {
    credit,
    paid: total - credit,
    payments: payments(input.payments, total - credit, settings),
  };
}
function repayment(v, balance, settings) {
  const a = amount(v.amountPaise);
  if (!a || a > balance)
    fail(
      "Repayment must be positive and cannot exceed outstanding balance",
      409,
    );
  return payments(
    [{ method: v.method, amountPaise: a, reference: v.reference }],
    a,
    settings,
  )[0];
}
function nextBalance(balance, delta) {
  amount(balance);
  const n = balance + delta;
  if (
    !Number.isSafeInteger(delta) ||
    !Number.isSafeInteger(n) ||
    n < 0 ||
    n > MAX
  )
    fail("Balance limit exceeded", 409);
  return n;
}
function page(v) {
  const p = Number(v ?? 1);
  if (!Number.isSafeInteger(p) || p < 1 || p > 10000) fail("Invalid page");
  return p;
}
module.exports = {
  MAX,
  idPattern,
  uuidPattern,
  amount,
  profile,
  salePayment,
  repayment,
  nextBalance,
  page,
};
