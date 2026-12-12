const Invoice = require("../models/Invoice"),
  Product = require("../models/Product"),
  Customer = require("../models/Customer"),
  Ledger = require("../models/CustomerLedger");
const { range, collector } = require("../utils/reports");
async function consume(query, fn) {
  let n = 0;
  const cursor = query.lean().cursor();
  try {
    for await (const row of cursor) {
      if (++n > 50000)
        throw Object.assign(
          new Error(
            "Report exceeds 50,000 records in one category. Narrow the date range or contact support.",
          ),
          { status: 422 },
        );
      fn(row);
    }
  } finally {
    await cursor.close();
  }
}
async function overview(req, res, next) {
  try {
    const r = range(req.query),
      storeId = req.store._id,
      c = collector(r),
      period = { $gte: r.start, $lt: r.end };
    await consume(
      Invoice.find({ storeId, status: "recorded", issuedAt: period })
        .select("issuedAt documentType billing creditPaise payments")
        .maxTimeMS(20000),
      c.invoice,
    );
    await consume(
      Ledger.find({ storeId, kind: "repayment", createdAt: period })
        .select("createdAt amountPaise payment.method")
        .maxTimeMS(20000),
      c.repayment,
    );
    await consume(
      Product.find({ storeId, isActive: true })
        .select("stockMilli lowStockMilli purchasePricePaise sellingPricePaise")
        .maxTimeMS(20000),
      c.product,
    );
    await consume(
      Customer.find({ storeId }).select("balancePaise").maxTimeMS(20000),
      c.customer,
    );
    res.set("Cache-Control", "no-store");
    res.json({
      success: true,
      report: { ...c.result(), generatedAt: new Date() },
    });
  } catch (e) {
    if (e.status)
      return res.status(e.status).json({ success: false, message: e.message });
    next(e);
  }
}
module.exports = { overview };
