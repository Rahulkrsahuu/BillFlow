export const dayIST = (v = new Date()) =>
  new Date(+new Date(v) + 19800000).toISOString().slice(0, 10);
export function dates(preset, now = new Date()) {
  const to = dayIST(now);
  return {
    from:
      preset === "today"
        ? to
        : preset === "week"
          ? dayIST(new Date(+now - 6 * 86400000))
          : preset === "year"
            ? to.slice(0, 4) + "-01-01"
            : to.slice(0, 7) + "-01",
    to,
  };
}
export function csvCell(v) {
  if (v === null || v === undefined) return "";
  let s = String(v);
  if (typeof v === "string" && /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
export function csv(rows) {
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
const ru = (v) => (v == null ? "" : v / 100);
export function reportCSV(r) {
  const rows = [
    ["BillFlow report", r.from, r.to],
    ["Currency", "INR"],
    ["Timezone", "Asia/Kolkata"],
    ["Metric", "Value"],
    ...Object.entries(r.totals).map(([k, v]) => [
      k.replace(/Paise$/, " (INR)"),
      k.endsWith("Paise") ? ru(v) : v,
    ]),
    [],
    [
      "Daily",
      "Orders",
      "Sales INR",
      "Paid at sale INR",
      "Credit INR",
      "Repayments INR",
    ],
    ...r.daily.map((d) => [
      d.date,
      d.orders,
      ru(d.salesPaise),
      ru(d.paidPaise),
      ru(d.creditPaise),
      ru(d.repaidPaise),
    ]),
    [],
    ["Payment method", "Sale payments INR", "Repayments INR"],
    ...Object.keys(r.payment).map((k) => [
      k,
      ru(r.payment[k]),
      ru(r.repayments[k]),
    ]),
    [],
    ["Top 20 products by net sales", "Unit", "Quantity", "Net sales INR"],
    ...r.products.map((p) => [
      p.name,
      p.unit,
      p.quantityMilli / 1000,
      ru(p.netPaise),
    ]),
    [],
    [
      "GST HSN",
      "Rate %",
      "Place of supply",
      "Taxable INR",
      "Tax INR",
      "CGST INR",
      "SGST INR",
      "UTGST INR",
      "IGST INR",
    ],
    ...r.gst.map((g) => [
      g.hsn,
      g.rateBp / 100,
      g.placeOfSupply,
      ru(g.netPaise),
      ru(g.taxPaise),
      ru(g.cgstPaise),
      ru(g.sgstPaise),
      ru(g.utgstPaise),
      ru(g.igstPaise),
    ]),
    [],
    ["Current inventory (not period historical)"],
    ...Object.entries(r.inventory).map(([k, v]) => [
      k.replace(/Paise$/, " (INR)"),
      k.endsWith("Paise") ? ru(v) : v,
    ]),
    [],
    ["Current customer balances"],
    ...Object.entries(r.customers).map(([k, v]) => [
      k.replace(/Paise$/, " (INR)"),
      k.endsWith("Paise") ? ru(v) : v,
    ]),
  ];
  return csv(rows);
}
