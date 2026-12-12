import test from "node:test";
import assert from "node:assert/strict";
import {
  displayFooter,
  defaultFooter,
  legacyFooter,
  preferences,
  resolveLogo,
  brandInk,
} from "../src/utils/invoice.mjs";
import { readFileSync } from "node:fs";
const png = "data:image/png;base64,AAAA",
  newLogo = "data:image/png;base64,BBBB";
test("legacy footer gets new suggested wording", () => {
  assert.equal(displayFooter(legacyFooter), defaultFooter);
  assert.match(displayFooter(legacyFooter, "hi"), /धन्यवाद/);
  assert.equal(preferences({ footer: legacyFooter }).footer, defaultFooter);
});
test("custom and blank footer preserved", () => {
  for (const f of ["Visit our shop again.", "", "Terms as agreed"])
    assert.equal(preferences({ footer: f }).footer, f);
  assert.equal(displayFooter(undefined), "");
});
test("saved logo wins over current logo", () => {
  assert.equal(resolveLogo(png, newLogo, true), png);
  assert.equal(resolveLogo(png, newLogo, false), png);
});
test("current logo requires explicit opt in and safe raster", () => {
  assert.equal(resolveLogo("", newLogo, false), "");
  assert.equal(resolveLogo("", newLogo, true), newLogo);
  assert.equal(resolveLogo("", "https://example.com/a.png", true), "");
  assert.equal(resolveLogo("", "data:image/svg+xml;base64,AAAA", true), "");
});
test("brand contrast and saved logo preference", () => {
  assert.equal(brandInk("#ffffff"), "#111827");
  assert.equal(brandInk("#111111"), "#ffffff");
  assert.equal(preferences({ showLogo: false }).showLogo, false);
});
test("PWA launches workspace with stable app identity", () => {
  const m = JSON.parse(
    readFileSync(new URL("../public/manifest.webmanifest", import.meta.url)),
  );
  assert.equal(m.id, "/");
  assert.equal(m.start_url, "/dashboard");
  assert.equal(m.scope, "/");
});
