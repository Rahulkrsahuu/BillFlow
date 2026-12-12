import test from "node:test";
import assert from "node:assert/strict";
import { lookupCandidates, validGTIN } from "../../frontend/src/utils/quickAdd.mjs";
test("UPC-A equivalent with leading zero is tried after exact", () =>
  assert.deepEqual(lookupCandidates("036000291452"), [
    "036000291452",
    "0036000291452",
  ]));
test("EAN equivalent tries exact first", () =>
  assert.deepEqual(lookupCandidates("0036000291452"), [
    "0036000291452",
    "036000291452",
  ]));
test("example EAN checksum is valid and unchanged", () => {
  assert.equal(validGTIN("8906133408459"), true);
  assert.deepEqual(lookupCandidates("8906133408459"), ["8906133408459"]);
});
test("internal codes, invalid check digits and arbitrary zeros are preserved", () => {
  for (const code of ["BF-ABC", "0036000291453", "000123"])
    assert.deepEqual(lookupCandidates(code), [code]);
  assert.deepEqual(lookupCandidates("a/b"), []);
});

