const DAY = 86400000,
  OFFSET = 19800000;
const bad = (message, status = 400) =>
  Object.assign(new Error(message), { status });
const dateKey = (v) =>
  new Date(+new Date(v) + OFFSET).toISOString().slice(0, 10);
function date(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v))
    throw bad("Invalid report date");
  const d = new Date(v + "T00:00:00+05:30");
  if (!Number.isFinite(+d) || dateKey(d) !== v)
    throw bad("Invalid report date");
  return d;
}
function range(q = {}, now = new Date()) {
  const today = dateKey(now),
    from = q.from ?? today.slice(0, 7) + "-01",
    to = q.to ?? today,
    start = date(from),
    end = new Date(+date(to) + DAY),
    days = (end - start) / DAY;
  if (days < 1 || days > 366) throw bad("Choose a date range of 1–366 days");
  return { from, to, start, end, days };
}
function add(a, b) {
  const v = a + b;
  if (
    !Number.isSafeInteger(a) ||
    !Number.isSafeInteger(b) ||
    !Number.isSafeInteger(v)
  )
    throw bad("Report amount exceeds safe integer range", 422);
  return v;
}
function amount(v) {
  if (!Number.isSafeInteger(v) || v < 0)
    throw bad("Invalid stored monetary or quantity value", 422);
  return v;
}
function multiply(price, qty) {
  const v = Number(
    (BigInt(amount(price)) * BigInt(amount(qty)) + 500n) / 1000n,
  );
  return amount(v);
}
function snapshotCosts(billing, products) {
  const costs = new Map(
    products.map((p) => [String(p._id), p.purchasePricePaise]),
  );
  return {
    ...billing,
    lines: billing.lines.map((l) => {
      const cost = costs.get(String(l.productId));
      return Number.isSafeInteger(cost) && cost >= 0
        ? { ...l, costPaise: multiply(cost, l.quantityMilli) }
        : { ...l };
    }),
  };
}
const methods = () => ({ cash: 0, upi: 0, card: 0 });
const taxKeys = ["cgstPaise", "sgstPaise", "utgstPaise", "igstPaise"];
function collector(r) {
  const days = Array.from({ length: r.days }, (_, i) => ({
    date: dateKey(new Date(+r.start + i * DAY)),
    orders: 0,
    salesPaise: 0,
    paidPaise: 0,
    creditPaise: 0,
    repaidPaise: 0,
  }));
  const byDay = new Map(days.map((d) => [d.date, d]));
  const totals = {
    orders: 0,
    salesPaise: 0,
    netPaise: 0,
    discountPaise: 0,
    taxPaise: 0,
    cgstPaise: 0,
    sgstPaise: 0,
    utgstPaise: 0,
    igstPaise: 0,
    roundOffPaise: 0,
    paidPaise: 0,
    creditPaise: 0,
    repaidPaise: 0,
    knownNetPaise: 0,
    knownCostPaise: 0,
    knownLines: 0,
    unknownLines: 0,
  };
  const payment = methods(),
    repayments = methods(),
    items = new Map(),
    taxGroups = new Map();
  const inventory = {
    activeProducts: 0,
    lowStock: 0,
    outOfStock: 0,
    costValuePaise: 0,
    retailValuePaise: 0,
  };
  const customers = { count: 0, withDues: 0, outstandingPaise: 0 };
  const inc = (o, k, v) => {
    o[k] = add(o[k], v);
  };
  function invoice(i) {
    const b = i.billing,
      d = byDay.get(dateKey(i.issuedAt));
    if (!d || !b) throw bad("Invalid stored invoice", 422);
    inc(totals, "orders", 1);
    inc(d, "orders", 1);
    for (const [k, v] of Object.entries({
      salesPaise: b.totalPaise,
      netPaise: b.taxablePaise,
      discountPaise: b.discountPaise,
      taxPaise: b.taxPaise,
      ...Object.fromEntries(taxKeys.map((k) => [k, b[k] ?? 0])),
    }))
      inc(totals, k, amount(v));
    inc(totals, "roundOffPaise", b.roundOffPaise ?? 0);
    inc(d, "salesPaise", amount(b.totalPaise));
    const credit = amount(i.creditPaise ?? 0);
    inc(totals, "creditPaise", credit);
    inc(d, "creditPaise", credit);
    let paid = 0;
    for (const p of i.payments || []) {
      if (!Object.hasOwn(payment, p.method))
        throw bad("Unknown payment method", 422);
      const a = amount(p.amountPaise);
      inc(payment, p.method, a);
      paid = add(paid, a);
    }
    if (add(paid, credit) !== b.totalPaise)
      throw bad("Stored invoice payment does not reconcile", 422);
    inc(totals, "paidPaise", paid);
    inc(d, "paidPaise", paid);
    for (const l of b.lines || []) {
      const key = String(l.productId) + "|" + l.unit;
      let row = items.get(key);
      if (!row) {
        row = {
          productId: String(l.productId),
          name: l.name,
          unit: l.unit,
          quantityMilli: 0,
          netPaise: 0,
        };
        items.set(key, row);
      }
      inc(row, "quantityMilli", amount(l.quantityMilli));
      inc(row, "netPaise", amount(l.taxablePaise));
      if (Number.isSafeInteger(l.costPaise) && l.costPaise >= 0) {
        inc(totals, "knownLines", 1);
        inc(totals, "knownNetPaise", amount(l.taxablePaise));
        inc(totals, "knownCostPaise", l.costPaise);
      } else inc(totals, "unknownLines", 1);
      if (i.documentType === "tax-invoice") {
        const k = JSON.stringify([
          l.hsn || "",
          l.taxRateBp ?? 0,
          b.placeOfSupply || "",
        ]);
        let g = taxGroups.get(k);
        if (!g) {
          g = {
            hsn: l.hsn || "",
            rateBp: l.taxRateBp ?? 0,
            placeOfSupply: b.placeOfSupply || "",
            netPaise: 0,
            taxPaise: 0,
            cgstPaise: 0,
            sgstPaise: 0,
            utgstPaise: 0,
            igstPaise: 0,
          };
          taxGroups.set(k, g);
        }
        inc(g, "netPaise", amount(l.taxablePaise));
        inc(g, "taxPaise", amount(l.taxPaise));
        for (const k of taxKeys) inc(g, k, amount(l[k] ?? 0));
      }
    }
  }
  function repayment(e) {
    const d = byDay.get(dateKey(e.createdAt));
    if (!d || !Object.hasOwn(repayments, e.payment?.method))
      throw bad("Invalid repayment record", 422);
    const a = amount(e.amountPaise);
    inc(repayments, e.payment.method, a);
    inc(totals, "repaidPaise", a);
    inc(d, "repaidPaise", a);
  }
  function product(p) {
    inc(inventory, "activeProducts", 1);
    const qty = amount(p.stockMilli);
    if (qty === 0) inc(inventory, "outOfStock", 1);
    if (qty <= p.lowStockMilli) inc(inventory, "lowStock", 1);
    inc(inventory, "costValuePaise", multiply(p.purchasePricePaise, qty));
    inc(inventory, "retailValuePaise", multiply(p.sellingPricePaise, qty));
  }
  function customer(c) {
    inc(customers, "count", 1);
    const v = amount(c.balancePaise ?? 0);
    if (v > 0) inc(customers, "withDues", 1);
    inc(customers, "outstandingPaise", v);
  }
  function result() {
    return {
      from: r.from,
      to: r.to,
      totals: {
        ...totals,
        collectionsPaise: add(totals.paidPaise, totals.repaidPaise),
        knownGrossProfitPaise: totals.knownLines
          ? add(totals.knownNetPaise, -totals.knownCostPaise)
          : null,
      },
      daily: days,
      payment,
      repayments,
      products: [...items.values()]
        .sort((a, b) => b.netPaise - a.netPaise)
        .slice(0, 20),
      gst: [...taxGroups.values()].sort(
        (a, b) => a.rateBp - b.rateBp || a.hsn.localeCompare(b.hsn),
      ),
      inventory,
      customers,
    };
  }
  return { invoice, repayment, product, customer, result };
}
module.exports = { dateKey, range, collector, snapshotCosts, multiply };
