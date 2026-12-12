import { test } from "node:test";
import assert from "node:assert/strict";
import {
  preferences,
  safeLogo,
  money,
  shareText,
} from "../src/utils/invoice.mjs";
test("saved settings and valid options", () => {
  assert.equal(
    preferences({ template: "luxury", paperSize: "58mm", language: "hi" })
      .template,
    "luxury",
  );
  assert.equal(
    preferences({ brandColor: "url(x)", template: "bad" }).brandColor,
    "#4F46E5",
  );
  assert.equal(preferences({ showLogo: false }).showLogo, false);
});
test("logo restricted to raster data URLs", () => {
  assert.equal(safeLogo("https://example.com/x.png"), "");
  assert.equal(safeLogo("data:image/svg+xml;base64,AAAA"), "");
  assert.equal(
    safeLogo("data:image/png;base64,AAAA"),
    "data:image/png;base64,AAAA",
  );
});
test("share excludes customer information", () => {
  const s = shareText(
    {
      business: { name: "Shop" },
      customer: { phone: "secret" },
      number: "INV/26/1",
      issuedAt: "2026-12-12T00:00:00Z",
      documentType: "receipt",
      billing: { totalPaise: 12345 },
    },
    (x) => x,
    "en",
  );
  assert.ok(s.includes(money(12345)));
  assert.ok(!s.includes("secret"));
});
