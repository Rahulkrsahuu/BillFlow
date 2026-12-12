const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { operation, apply, subtotal, lineTotal } = require("../utils/cart");
const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e.status === 400 || e.status === 404 || e.status === 409)
      return res.status(e.status).json({ success: false, message: e.message });
    next(e);
  }
};
async function current(storeId) {
  let cart = await Cart.findOne({ storeId }).lean();
  if (cart) return cart;
  try {
    await Cart.create({ storeId });
  } catch (e) {
    if (e.code !== 11000) throw e;
  }
  return Cart.findOne({ storeId }).lean();
}
function view(c) {
  return {
    id: String(c._id),
    revision: c.revision,
    lines: c.lines.map((l) => ({
      ...l,
      productId: String(l.productId),
      lineTotalPaise: lineTotal(l),
    })),
    subtotalPaise: subtotal(c.lines),
    updatedAt: c.updatedAt,
  };
}
const get = wrap(async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ success: true, cart: view(await current(req.store._id)) });
});
const change = wrap(async (req, res) => {
  const op = operation(req.body);
  const storeId = req.store._id;
  for (let i = 0; i < 8; i++) {
    const c = await current(storeId);
    if (c.recentOps.includes(op.operationId))
      return res.json({ success: true, cart: view(c) });
    if (op.action !== "add" && c.revision !== op.revision)
      return res
        .status(409)
        .json({
          success: false,
          message: "Cart changed on another device. Review the latest cart.",
        });
    let product = null;
    if (["add", "set"].includes(op.action))
      product = await Product.findOne({
        _id: op.productId,
        storeId,
        isActive: true,
      })
        .select(
          "name barcode unit sellingPricePaise taxRateBp stockMilli isActive",
        )
        .lean();
    const lines = apply(c.lines, op, product);
    const updated = await Cart.findOneAndUpdate(
      { _id: c._id, revision: c.revision },
      {
        $set: { lines },
        $inc: { revision: 1 },
        $push: { recentOps: { $each: [op.operationId], $slice: -256 } },
      },
      { new: true },
    ).lean();
    if (!updated) continue;
    req.app
      .get("billflowIO")
      ?.to("store:" + String(storeId))
      .emit("cart:changed", { revision: updated.revision });
    return res.json({ success: true, cart: view(updated) });
  }
  res
    .status(409)
    .json({ success: false, message: "Cart busy. Refresh and try again." });
});
module.exports = { get, change };
