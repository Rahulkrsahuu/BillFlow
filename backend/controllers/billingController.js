const mongoose = require("mongoose");
const crypto = require("node:crypto");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Store = require("../models/Store");
const Invoice = require("../models/Invoice");
const Counter = require("../models/InvoiceCounter");
const {
  quote,
  payments,
  customer,
  fiscalYear,
  invoiceNumber,
  fail,
} = require("../utils/billing");
const Customer = require("../models/Customer"),
  Ledger = require("../models/CustomerLedger");
const { snapshotCosts } = require("../utils/reports");
const { salePayment, nextBalance } = require("../utils/credit");
const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e.status)
      return res.status(e.status).json({ success: false, message: e.message });
    if (
      e.code === 20 ||
      /Transaction numbers are only allowed/.test(e.message || "")
    )
      return res
        .status(503)
        .json({
          success: false,
          message:
            "Checkout requires MongoDB replica set or Atlas. No sale was completed by this request.",
        });
    if (e.code === 11000)
      return res
        .status(409)
        .json({
          success: false,
          message: "Checkout conflict. Review recent sales before retrying.",
        });
    next(e);
  }
};
async function getQuote(storeId, input, session) {
  const store = await Store.findById(storeId).session(session).lean();
  const cart = await Cart.findOne({ storeId }).session(session).lean();
  if (!store || !cart) fail("Cart unavailable", 409);
  const products = await Product.find({
    storeId,
    _id: { $in: cart.lines.map((l) => l.productId) },
  })
    .select(
      "name barcode sku hsn unit sellingPricePaise purchasePricePaise taxRateBp stockMilli isActive",
    )
    .session(session)
    .lean();
  return {
    store,
    cart,
    products,
    billing: quote(cart, products, store, input),
  };
}
function snapshot(s) {
  return {
    name: s.name,
    address: s.address,
    phone: s.phone,
    email: s.email,
    website: s.website,
    state: s.state,
    logo: s.logo,
    currency: s.currency,
    taxSettings: s.taxSettings,
    invoiceSettings: s.invoiceSettings,
    paymentSettings: s.paymentSettings,
  };
}
function response(i) {
  return {
    id: String(i._id),
    number: i.number,
    issuedAt: i.issuedAt,
    totalPaise: i.billing.totalPaise,
    documentType: i.documentType,
    status: i.status,
    creditPaise: i.creditPaise || 0,
    payments: i.payments,
  };
}
const preview = wrap(async (req, res) => {
  const { billing, store } = await getQuote(req.store._id, req.body, null);
  res.set("Cache-Control", "no-store");
  res.json({
    success: true,
    billing,
    paymentMethods: ["cash", "upi", "card"].filter(
      (m) => store.paymentSettings?.[m] ?? m !== "card",
    ),
  });
});
const recent = wrap(async (req, res) => {
  const rows = await Invoice.find({ storeId: req.store._id })
    .sort({ issuedAt: -1 })
    .limit(10)
    .select(
      "number issuedAt billing.totalPaise documentType status creditPaise payments",
    )
    .lean();
  res.set("Cache-Control", "no-store");
  res.json({ success: true, invoices: rows.map(response) });
});
const checkout = wrap(async (req, res) => {
  const b = req.body || {},
    storeId = req.store._id;
  if (
    typeof b.checkoutId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      b.checkoutId,
    ) ||
    typeof b.quoteToken !== "string" ||
    !/^[a-f0-9]{64}$/.test(b.quoteToken)
  )
    fail("Invalid checkout request");
  const requestHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(b))
    .digest("hex");
  const findExisting = () =>
    Invoice.findOne({ storeId, checkoutId: b.checkoutId })
      .select("+requestHash")
      .lean();
  const prior = await findExisting();
  if (prior) {
    if (prior.requestHash !== requestHash)
      fail("Checkout ID already used with different data", 409);
    return res.json({
      success: true,
      invoice: response(prior),
      replayed: true,
    });
  }
  const session = await mongoose.startSession();
  let invoice;
  let replayed = false;
  try {
    await session.withTransaction(
      async () => {
        const old = await Invoice.findOne({ storeId, checkoutId: b.checkoutId })
          .select("+requestHash")
          .session(session)
          .lean();
        if (old) {
          if (old.requestHash !== requestHash)
            fail("Checkout ID already used with different data", 409);
          invoice = old;
          replayed = true;
          return;
        }
        const { store, cart, billing, products } = await getQuote(
          storeId,
          b,
          session,
        );
        if (billing.quoteToken !== b.quoteToken)
          fail(
            "Prices, settings or cart changed. Recalculate and review.",
            409,
          );
        const payment = salePayment(
          b,
          billing.totalPaise,
          store.paymentSettings,
        );
        const pay = payment.payments;
        const linked = b.customerId
          ? await Customer.findOne({ _id: b.customerId, storeId })
              .session(session)
              .lean()
          : null;
        if (b.customerId && !linked) fail("Customer not found", 404);
        const buyer = customer(
          linked
            ? {
                name: linked.name,
                phone: linked.phone,
                address: linked.address,
                gstin: linked.gstin,
              }
            : b.customer,
        );
        if (buyer.gstin && !buyer.name) fail("Enter registered customer name");
        if (buyer.gstin && !buyer.address)
          fail("Enter registered customer billing address");
        const issuedAt = new Date(),
          year = fiscalYear(issuedAt);
        const counter = await Counter.findOneAndUpdate(
          { storeId, fiscalYear: year },
          { $inc: { sequence: 1 } },
          { upsert: true, new: true, session, setDefaultsOnInsert: false },
        );
        const number = invoiceNumber(
          store.invoiceSettings?.prefix,
          year,
          counter.sequence,
        );
        // Claim the current revision in the same transaction. Existing cart writers also guard on revision.
        const claim = await Cart.updateOne(
          { _id: cart._id, storeId, revision: cart.revision },
          { $set: { lines: [] }, $inc: { revision: 1 } },
          { session },
        );
        if (claim.modifiedCount !== 1)
          fail("Cart changed. Review before checkout.", 409);
        for (const l of billing.lines) {
          const r = await Product.updateOne(
            {
              _id: l.productId,
              storeId,
              isActive: true,
              stockMilli: { $gte: l.quantityMilli },
            },
            {
              $inc: { stockMilli: -l.quantityMilli },
              $push: {
                movements: {
                  $each: [
                    {
                      deltaMilli: -l.quantityMilli,
                      reason: "Sale " + number,
                      at: issuedAt,
                      actorId: req.user._id,
                    },
                  ],
                  $slice: -100,
                },
              },
            },
            { session },
          );
          if (r.modifiedCount !== 1) fail("Insufficient stock: " + l.name, 409);
        }
        const [created] = await Invoice.create(
          [
            {
              storeId,
              cartId: cart._id,
              cartRevision: cart.revision,
              checkoutId: b.checkoutId,
              requestHash,
              number,
              fiscalYear: year,
              issuedAt,
              actorId: req.user._id,
              documentType:
                billing.registrationType === "regular"
                  ? "tax-invoice"
                  : billing.registrationType === "composition"
                    ? "bill-of-supply"
                    : "receipt",
              business: snapshot(store),
              customer: buyer,
              ...(linked ? { customerId: linked._id } : {}),
              creditPaise: payment.credit,
              billing: snapshotCosts(billing, products),
              payments: pay,
            },
          ],
          { session },
        );
        if (linked) {
          const balance = nextBalance(linked.balancePaise, payment.credit);
          nextBalance(linked.purchasePaise, billing.totalPaise);
          const r = await Customer.updateOne(
            { _id: linked._id, storeId },
            {
              $inc: {
                balancePaise: payment.credit,
                purchasePaise: billing.totalPaise,
                purchaseCount: 1,
              },
            },
            { session },
          );
          if (r.matchedCount !== 1) fail("Customer unavailable", 409);
          await Ledger.create(
            [
              {
                storeId,
                customerId: linked._id,
                actorId: req.user._id,
                kind: "sale",
                amountPaise: payment.credit,
                balanceAfterPaise: balance,
                invoiceId: created._id,
                invoiceNumber: number,
                operationId: "sale:" + b.checkoutId,
              },
            ],
            { session },
          );
        }
        invoice = created.toObject();
      },
      { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } },
    );
  } catch (e) {
    const old = await findExisting();
    if (!old || old.requestHash !== requestHash) throw e;
    invoice = old;
    replayed = true;
  } finally {
    await session.endSession();
  }
  req.app
    .get("billflowIO")
    ?.to("store:" + String(storeId))
    .emit("cart:changed", { revision: invoice.cartRevision + 1 });
  res
    .status(replayed ? 200 : 201)
    .json({ success: true, invoice: response(invoice), replayed });
});
module.exports = { preview, checkout, recent };
