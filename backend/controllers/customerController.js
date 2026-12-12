const mongoose = require("mongoose"),
  crypto = require("node:crypto");
const Customer = require("../models/Customer"),
  Ledger = require("../models/CustomerLedger"),
  Invoice = require("../models/Invoice");
const {
  profile,
  repayment,
  nextBalance,
  page,
  idPattern,
  uuidPattern,
} = require("../utils/credit");
const { fail } = require("../utils/billing");
const wrap = (fn) => async (req, res, next) => {
  try {
    res.set("Cache-Control", "private, no-store");
    await fn(req, res);
  } catch (e) {
    if (e.status)
      return res.status(e.status).json({ success: false, message: e.message });
    if (e.code === 11000)
      return res
        .status(409)
        .json({
          success: false,
          message: "Duplicate customer phone or operation. Refresh and review.",
        });
    next(e);
  }
};
const safe = (c) => ({
  id: String(c._id),
  name: c.name,
  phone: c.phone,
  address: c.address,
  gstin: c.gstin,
  balancePaise: c.balancePaise,
  purchasePaise: c.purchasePaise,
  purchaseCount: c.purchaseCount,
  repaidPaise: c.repaidPaise,
});
const entry = (e) => ({
  id: String(e._id),
  kind: e.kind,
  amountPaise: e.amountPaise,
  balanceAfterPaise: e.balanceAfterPaise,
  invoiceId: e.invoiceId ? String(e.invoiceId) : null,
  invoiceNumber: e.invoiceNumber,
  createdAt: e.createdAt,
  payment: e.payment,
});
const scope = (req) => {
  if (!idPattern.test(req.params.id)) fail("Invalid customer ID");
  return { storeId: req.store._id, _id: req.params.id };
};
const list = wrap(async (req, res) => {
  const filter = { storeId: req.store._id },
    p = page(req.query.page),
    q = req.query.q ?? "";
  if (typeof q !== "string" || q.length > 100) fail("Invalid search");
  if (q.trim()) {
    const re = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: re }, { phone: re }, { phoneKey: re }];
  }
  if (req.query.due === "1") filter.balancePaise = { $gt: 0 };
  const [rows, total, stats] = await Promise.all([
    Customer.find(filter)
      .sort({ name: 1, _id: 1 })
      .skip((p - 1) * 20)
      .limit(20)
      .lean(),
    Customer.countDocuments(filter),
    Customer.aggregate([
      { $match: { storeId: req.store._id } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          outstandingPaise: { $sum: "$balancePaise" },
          debtors: { $sum: { $cond: [{ $gt: ["$balancePaise", 0] }, 1, 0] } },
        },
      },
    ]),
  ]);
  res.json({
    success: true,
    customers: rows.map(safe),
    total,
    page: p,
    stats: stats[0] || { count: 0, outstandingPaise: 0, debtors: 0 },
  });
});
const create = wrap(async (req, res) => {
  const c = await Customer.create({
    ...profile(req.body),
    storeId: req.store._id,
  });
  res.status(201).json({ success: true, customer: safe(c) });
});
const update = wrap(async (req, res) => {
  const c = await Customer.findOneAndUpdate(
    scope(req),
    { $set: profile(req.body) },
    { new: true, runValidators: true },
  );
  if (!c) fail("Customer not found", 404);
  res.json({ success: true, customer: safe(c) });
});
const get = wrap(async (req, res) => {
  const c = await Customer.findOne(scope(req)).lean();
  if (!c) fail("Customer not found", 404);
  res.json({ success: true, customer: safe(c) });
});
const history = wrap(async (req, res) => {
  const f = scope(req),
    c = await Customer.exists(f);
  if (!c) fail("Customer not found", 404);
  const p = page(req.query.page),
    where = { storeId: f.storeId, customerId: c._id };
  const [rows, total] = await Promise.all([
    Ledger.find(where)
      .sort({ createdAt: -1, _id: -1 })
      .skip((p - 1) * 20)
      .limit(20)
      .lean(),
    Ledger.countDocuments(where),
  ]);
  res.json({ success: true, entries: rows.map(entry), page: p, total });
});
const purchases = wrap(async (req, res) => {
  const f = scope(req),
    c = await Customer.exists(f);
  if (!c) fail("Customer not found", 404);
  const p = page(req.query.page),
    where = { storeId: f.storeId, customerId: c._id };
  const [rows, total] = await Promise.all([
    Invoice.find(where)
      .select("number issuedAt billing.totalPaise creditPaise")
      .sort({ issuedAt: -1, _id: -1 })
      .skip((p - 1) * 20)
      .limit(20)
      .lean(),
    Invoice.countDocuments(where),
  ]);
  res.json({
    success: true,
    invoices: rows.map((i) => ({
      id: String(i._id),
      number: i.number,
      issuedAt: i.issuedAt,
      totalPaise: i.billing.totalPaise,
      creditPaise: i.creditPaise || 0,
    })),
    page: p,
    total,
  });
});
const repay = wrap(async (req, res) => {
  const f = scope(req),
    b = req.body || {};
  if (typeof b.operationId !== "string" || !uuidPattern.test(b.operationId))
    fail("Invalid repayment ID");
  const operationId = "repay:" + b.operationId,
    hash = crypto
      .createHash("sha256")
      .update(
        JSON.stringify([
          req.params.id,
          b.amountPaise,
          b.method,
          b.reference ?? "",
        ]),
      )
      .digest("hex");
  const find = () =>
    Ledger.findOne({ storeId: f.storeId, operationId })
      .select("+requestHash")
      .lean();
  let saved = await find(),
    replayed = !!saved;
  const verify = (e) => {
    if (e.requestHash !== hash || String(e.customerId) !== req.params.id)
      fail("Repayment ID already used", 409);
  };
  if (saved) verify(saved);
  else {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(
        async () => {
          const old = await Ledger.findOne({ storeId: f.storeId, operationId })
            .select("+requestHash")
            .session(session)
            .lean();
          if (old) {
            verify(old);
            saved = old;
            replayed = true;
            return;
          }
          const c = await Customer.findOne(f).session(session).lean();
          if (!c) fail("Customer not found", 404);
          const payment = repayment(
            b,
            c.balancePaise,
            req.store.paymentSettings,
          );
          const balance = nextBalance(c.balancePaise, -payment.amountPaise);
          nextBalance(c.repaidPaise, payment.amountPaise);
          const r = await Customer.updateOne(
            { ...f, balancePaise: c.balancePaise },
            {
              $inc: {
                balancePaise: -payment.amountPaise,
                repaidPaise: payment.amountPaise,
              },
            },
            { session },
          );
          if (r.modifiedCount !== 1)
            fail("Balance changed. Refresh and review.", 409);
          const [row] = await Ledger.create(
            [
              {
                storeId: f.storeId,
                customerId: c._id,
                actorId: req.user._id,
                kind: "repayment",
                amountPaise: payment.amountPaise,
                balanceAfterPaise: balance,
                operationId,
                requestHash: hash,
                payment,
              },
            ],
            { session },
          );
          saved = row.toObject();
        },
        { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } },
      );
    } catch (e) {
      const old = await find();
      if (!old) throw e;
      verify(old);
      saved = old;
      replayed = true;
    } finally {
      await session.endSession();
    }
  }
  res
    .status(replayed ? 200 : 201)
    .json({ success: true, entry: entry(saved), replayed });
});
module.exports = { list, create, update, get, history, purchases, repay };
