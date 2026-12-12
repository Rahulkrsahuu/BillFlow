import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  languageList,
  languageCodes,
  languageName,
  normalizeLanguage,
  formatLocale,
  isRTL,
} from "../src/i18n/languages.mjs";
import { regional, footerTranslations } from "../src/i18n/regional.mjs";
import {
  preferences,
  money,
  invoiceDate,
  displayFooter,
  defaultFooter,
} from "../src/utils/invoice.mjs";
const require = createRequire(import.meta.url);
test("24 unique options and backend parity", () => {
  assert.equal(languageCodes.length, 24);
  assert.equal(new Set(languageCodes).size, 24);
  assert.deepEqual(languageCodes, require("../../backend/utils/languages.js"));
});
test("12 core dictionaries have translated navigation and invoice labels", () => {
  const core = languageList.filter((x) => x.coverage === "core");
  assert.equal(core.length, 12);
  for (const x of core) {
    assert.ok(Object.keys(regional[x.code]).length >= 48);
    for (const k of [
      "dashboard",
      "billing",
      "invTotal",
      "landTitle",
      "landFeatures",
    ])
      assert.ok(regional[x.code][k]);
    assert.ok(footerTranslations[x.code]);
  }
});
test("fallback and preview options clearly identified", () => {
  assert.match(languageName("sat-Olck"), /fallback/);
  assert.match(languageName("mni-Mtei"), /fallback/);
  assert.match(languageName("brx"), /preview/);
  assert.match(languageName("ta"), /partial/);
});
test("all locales work with Intl and invoice preferences", () => {
  for (const x of languageList) {
    assert.equal(preferences({ language: x.code }).language, x.code);
    assert.ok(money(12345, x.code));
    assert.ok(invoiceDate("2026-12-12T00:00:00Z", x.code));
    assert.equal(formatLocale(x.code), x.locale);
  }
});
test("normalization and RTL language metadata", () => {
  assert.equal(normalizeLanguage("hi-latn"), "hi-Latn");
  assert.equal(normalizeLanguage("bn-IN"), "bn");
  assert.equal(normalizeLanguage("invalid"), "en");
  assert.ok(isRTL("ur"));
  assert.ok(isRTL("sd-Arab"));
  assert.ok(!isRTL("ta"));
});
test("regional default footer and custom text preservation", () => {
  assert.equal(displayFooter(defaultFooter, "ta"), footerTranslations.ta);
  assert.equal(displayFooter("Custom footer", "ta"), "Custom footer");
  assert.equal(displayFooter("", "ur"), "");
});
