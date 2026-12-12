const idPattern = /^[a-f0-9]{24}$/i;
const bad = (message) => Object.assign(new Error(message), { status: 400 });
function day(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw bad("Invalid date");
  const d = new Date(value + "T00:00:00+05:30");
  if (
    !Number.isFinite(+d) ||
    new Date(+d + 19800000).toISOString().slice(0, 10) !== value
  )
    throw bad("Invalid date");
  return d;
}
function filters(storeId, q = {}) {
  const filter = { storeId };
  const page = q.page === undefined ? 1 : Number(q.page);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
    throw bad("Invalid page");
  const search = q.search ?? "";
  if (typeof search !== "string" || search.length > 100)
    throw bad("Invalid search");
  if (search.trim()) {
    const re = new RegExp(
      search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { number: re },
      { "customer.name": re },
      { "customer.phone": re },
    ];
  }
  if (q.from || q.to) {
    filter.issuedAt = {};
    if (q.from) filter.issuedAt.$gte = day(q.from);
    if (q.to) filter.issuedAt.$lt = new Date(+day(q.to) + 86400000);
    if (
      filter.issuedAt.$gte &&
      filter.issuedAt.$lt &&
      filter.issuedAt.$gte >= filter.issuedAt.$lt
    )
      throw bad("Invalid date range");
  }
  if (q.type) {
    if (!["tax-invoice", "bill-of-supply", "receipt"].includes(q.type))
      throw bad("Invalid document type");
    filter.documentType = q.type;
  }
  return { filter, page, limit: 20 };
}
const pick = (obj, keys) =>
  Object.fromEntries(
    keys.filter((k) => obj?.[k] !== undefined).map((k) => [k, obj[k]]),
  );
function summary(i) {
  return {
    id: String(i._id),
    number: i.number,
    issuedAt: i.issuedAt,
    documentType: i.documentType,
    status: i.status,
    customerName: i.customer?.name || "",
    totalPaise: i.billing?.totalPaise ?? 0,
    creditPaise: i.creditPaise ?? 0,
  };
}
function detail(i) {
  const b = i.business || {},
    bill = i.billing || {};
  return {
    ...summary(i),
    business: {
      ...pick(b, [
        "name",
        "address",
        "phone",
        "email",
        "website",
        "state",
        "logo",
        "currency",
      ]),
      taxSettings: pick(b.taxSettings, [
        "registrationType",
        "gstin",
        "pricingType",
      ]),
      invoiceSettings: pick(b.invoiceSettings, [
        "template",
        "brandColor",
        "language",
        "footer",
        "terms",
        "paperSize",
        "showLogo",
        "showPaymentDetails",
      ]),
    },
    customer: pick(i.customer, ["name", "phone", "address", "gstin"]),
    billing: {
      ...pick(bill, [
        "registrationType",
        "pricingType",
        "placeOfSupply",
        "taxMode",
        "subtotalPaise",
        "lineDiscountPaise",
        "billDiscountPaise",
        "discountPaise",
        "taxablePaise",
        "taxPaise",
        "cgstPaise",
        "sgstPaise",
        "utgstPaise",
        "igstPaise",
        "roundOffPaise",
        "totalPaise",
      ]),
      lines: (bill.lines || []).map((l) =>
        pick(l, [
          "name",
          "sku",
          "hsn",
          "unit",
          "quantityMilli",
          "sellingPricePaise",
          "taxRateBp",
          "grossPaise",
          "lineDiscountPaise",
          "billDiscountPaise",
          "taxablePaise",
          "taxPaise",
          "cgstPaise",
          "sgstPaise",
          "utgstPaise",
          "igstPaise",
          "totalPaise",
        ]),
      ),
    },
    payments: (i.payments || []).map((p) =>
      pick(p, [
        "method",
        "amountPaise",
        "tenderedPaise",
        "changePaise",
        "reference",
      ]),
    ),
  };
}
module.exports = { filters, summary, detail, idPattern };
