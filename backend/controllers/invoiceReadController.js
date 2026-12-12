const Invoice = require("../models/Invoice");
const { filters, summary, detail, idPattern } = require("../utils/invoiceRead");
const wrap = (fn) => async (req, res, next) => {
  try {
    res.set("Cache-Control", "private, no-store");
    await fn(req, res);
  } catch (e) {
    if (e.status === 400)
      return res.status(400).json({ success: false, message: e.message });
    next(e);
  }
};
const list = wrap(async (req, res) => {
  const { filter, page, limit } = filters(req.store._id, req.query);
  const [rows, total] = await Promise.all([
    Invoice.find(filter)
      .select(
        "number issuedAt documentType status customer.name billing.totalPaise creditPaise",
      )
      .sort({ issuedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Invoice.countDocuments(filter),
  ]);
  res.json({ success: true, invoices: rows.map(summary), page, limit, total });
});
const get = wrap(async (req, res) => {
  if (!idPattern.test(req.params.id))
    return res
      .status(404)
      .json({ success: false, message: "Invoice not found" });
  const i = await Invoice.findOne({
    _id: req.params.id,
    storeId: req.store._id,
  })
    .select(
      "number issuedAt documentType status business customer billing payments creditPaise",
    )
    .lean();
  if (!i)
    return res
      .status(404)
      .json({ success: false, message: "Invoice not found" });
  res.json({ success: true, invoice: detail(i) });
});
module.exports = { list, get };
