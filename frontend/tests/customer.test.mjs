import test from "node:test";
import assert from "node:assert/strict";
import { toPaise, reminder } from "../src/utils/customer.mjs";
test("decimal input exact", () => {
  assert.equal(toPaise("12.34"), 1234);
  assert.equal(toPaise("0.1"), 10);
});
test("invalid money rejected", () => {
  for (const v of ["-1", "1.001", "1e3", "", "NaN"])
    assert.throws(() => toPaise(v));
});
test("reminder does not include phone or address", () => {
  const s = reminder(
    "Shop",
    { name: "A", balancePaise: 100, phone: "secret", address: "private" },
    String,
    (x) => x,
  );
  assert.ok(s.includes("100"));
  assert.ok(!s.includes("secret"));
  assert.ok(!s.includes("private"));
});
