const test = require("node:test");
const assert = require("node:assert/strict");
const { validate } = require("../validators/storeSettings");
const tax = {
  registrationType: "regular",
  gstin: "09ABCDE1234F1Z5",
  pricingType: "inclusive",
  defaultRate: 5,
};
const invoice = {
  prefix: "INV",
  template: "modern",
  brandColor: "#4F46E5",
  language: "hi",
  footer: "Thanks",
  terms: "",
  paperSize: "A4",
  roundOff: false,
  showLogo: true,
  showPaymentDetails: true,
};
const payment = {
  cash: true,
  upi: true,
  card: false,
  credit: false,
  upiId: "shop@bank",
  bankName: "",
  accountName: "",
  accountNumber: "",
  ifsc: "",
};
const profile = {
  name: "Test store",
  businessType: "grocery",
  phone: "",
  address: "",
  email: "",
  website: "",
  state: "",
  logo: "",
};
test("regular tax settings preserve rate and GSTIN", () =>
  assert.deepEqual(validate("tax", tax), tax));
test("non-GST and composition cannot save nonzero separate rate", () => {
  assert.equal(
    validate("tax", { ...tax, registrationType: "none" }).defaultRate,
    0,
  );
  assert.equal(validate("tax", { ...tax, registrationType: "none" }).gstin, "");
  assert.equal(
    validate("tax", { ...tax, registrationType: "composition" }).defaultRate,
    0,
  );
});
test("invalid tax rate or GSTIN is rejected", () => {
  assert.throws(() => validate("tax", { ...tax, defaultRate: -1 }));
  assert.throws(() => validate("tax", { ...tax, gstin: "fake" }));
});
test("invoice template and paper matching", () => {
  assert.deepEqual(validate("invoice", invoice), invoice);
  assert.throws(() => validate("invoice", { ...invoice, paperSize: "80mm" }));
  assert.equal(
    validate("invoice", { ...invoice, template: "thermal", paperSize: "80mm" })
      .template,
    "thermal",
  );
});
test("payment options and account fields", () => {
  assert.deepEqual(validate("payment", payment), payment);
  assert.throws(() =>
    validate("payment", { ...payment, cash: false, upi: false }),
  );
  assert.throws(() => validate("payment", { ...payment, ifsc: "BAD" }));
});
test("profile rejects executable URLs and non-PNG logos, ignores ownerId", () => {
  assert.deepEqual(
    validate("profile", { ...profile, ownerId: "other" }),
    profile,
  );
  assert.throws(() =>
    validate("profile", { ...profile, website: "javascript:alert(1)" }),
  );
  assert.throws(() =>
    validate("profile", { ...profile, logo: "data:image/svg+xml;base64,AAAA" }),
  );
});
