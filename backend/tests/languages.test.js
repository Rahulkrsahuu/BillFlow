const test = require("node:test");
const assert = require("node:assert/strict");
const languages = require("../utils/languages");
const { validate } = require("../validators/storeSettings");
const config = {
  prefix: "INV",
  template: "modern",
  brandColor: "#4F46E5",
  footer: "",
  terms: "",
  paperSize: "A4",
  roundOff: false,
  showLogo: true,
  showPaymentDetails: true,
};
test("all 24 invoice language codes accepted by settings validation", () => {
  assert.equal(languages.length, 24);
  for (const language of languages)
    assert.equal(
      validate("invoice", { ...config, language }).language,
      language,
    );
});
test("arbitrary languages rejected", () => {
  assert.throws(
    () => validate("invoice", { ...config, language: "made-up" }),
    /Invalid language/,
  );
});
