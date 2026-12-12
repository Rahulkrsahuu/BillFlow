import test from "node:test";
import assert from "node:assert/strict";
import { dates, csvCell, csv, reportCSV } from "../src/utils/reports.mjs";
test("date presets use IST", () =>
  assert.deepEqual(dates("week", new Date("2026-12-01T19:00:00Z")), {
    from: "2026-11-26",
    to: "2026-12-02",
  }));
test("CSV escapes quotes and neutralizes common formula prefixes", () => {
  assert.equal(csvCell("=SUM(1,2)"), `"'=SUM(1,2)"`);
  assert.equal(csvCell("  @cmd"), `"'  @cmd"`);
  assert.equal(csvCell('a"b'), `"a""b"`);
  assert.equal(csvCell(-5), '"-5"');
  assert.ok(csv([["x"]]).startsWith("\uFEFF"));
});
test("report exports rupees not paise", () => {
  const s = reportCSV({
    from: "2026-12-01",
    to: "2026-12-02",
    totals: { salesPaise: 12345, knownGrossProfitPaise: null },
    daily: [],
    payment: { cash: 100 },
    repayments: { cash: 0 },
    products: [],
    gst: [],
    inventory: {},
    customers: {},
  });
  assert.ok(s.includes('"sales (INR)","123.45"'));
  assert.ok(s.includes('"knownGrossProfit (INR)",'));
});
