const Product = require("../models/Product");
const Store = require("../models/Store");
const {
  productInput,
  adjustment,
  MAX_STOCK,
  escapeRegex,
} = require("../validators/product");
const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });
const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e.code === 11000)
      return fail(res, 409, "SKU or barcode already exists");
    if (e.status === 400 || e.name === "ValidationError")
      return fail(res, 400, e.message);
    next(e);
  }
};
async function requireStore(req, res, next) {
  try {
    const store = await Store.findOne({ ownerId: req.user._id });
    if (!store || req.user.role !== "owner")
      return fail(res, 403, "Store access denied");
    req.store = store;
    next();
  } catch (e) {
    next(e);
  }
}
const scope = (req) => ({ storeId: req.store._id });
const validId = (id) => typeof id === "string" && /^[0-9a-f]{24}$/i.test(id);
const queryId = (req) => ({ ...scope(req), _id: req.params.id });
const list = wrap(async (req, res) => {
  const raw =
    typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
  const status = req.query.status || "active";
  const filter = { ...scope(req) };
  if (status === "archived") filter.isActive = false;
  else {
    filter.isActive = true;
    if (status === "low")
      filter.$expr = { $lte: ["$stockMilli", "$lowStockMilli"] };
    if (status === "out") filter.stockMilli = 0;
    if (status === "expiring") {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() + 30);
      filter.expiry = { $ne: "", $lte: d.toISOString().slice(0, 10) };
    }
  }
  if (raw) {
    const re = new RegExp(escapeRegex(raw), "i");
    filter.$or = ["name", "category", "sku", "barcode"].map((key) => ({
      [key]: re,
    }));
  }
  const page = Math.min(100000, Math.max(1, parseInt(req.query.page, 10) || 1));
  const limit = 20;
  const [products, total, active, low, out] = await Promise.all([
    Product.find(filter)
      .select("-movements -image")
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
    Product.countDocuments({ ...scope(req), isActive: true }),
    Product.countDocuments({
      ...scope(req),
      isActive: true,
      $expr: { $lte: ["$stockMilli", "$lowStockMilli"] },
    }),
    Product.countDocuments({ ...scope(req), isActive: true, stockMilli: 0 }),
  ]);
  res.json({
    success: true,
    products,
    total,
    page,
    limit,
    stats: { active, low, out },
  });
});
const get = wrap(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, "Invalid product ID");
  const product = await Product.findOne(queryId(req));
  if (!product) return fail(res, 404, "Product not found");
  res.json({ success: true, product });
});
const barcode = wrap(async (req, res) => {
  const value = req.params.barcode;
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(value))
    return fail(res, 400, "Invalid barcode");
  const product = await Product.findOne({
    ...scope(req),
    barcode: value,
    isActive: true,
  }).select("-movements -image");
  if (!product) return fail(res, 404, "Product not found");
  res.json({ success: true, product });
});
const create = wrap(async (req, res) => {
  const data = productInput(
    req.body,
    true,
    req.store.taxSettings?.defaultRate ?? 0,
  );
  const product = await Product.create({
    ...data,
    ...scope(req),
    movements: data.stockMilli
      ? [
          {
            deltaMilli: data.stockMilli,
            reason: "Opening stock",
            at: new Date(),
            actorId: req.user._id,
          },
        ]
      : [],
  });
  res.status(201).json({ success: true, product });
});
const update = wrap(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, "Invalid product ID");
  const data = productInput(req.body, false);
  const version = new Date(req.body.version);
  if (!Number.isFinite(+version)) return fail(res, 400, "Invalid version");
  const old = await Product.findOne(queryId(req));
  if (!old) return fail(res, 404, "Product not found");
  if (old.unit !== data.unit)
    return fail(res, 400, "Unit cannot be changed after creation");
  const product = await Product.findOneAndUpdate(
    { ...queryId(req), updatedAt: version, isActive: true },
    { $set: data },
    { new: true, runValidators: true },
  );
  if (!product) return fail(res, 409, "Product changed. Reload before saving");
  res.json({ success: true, product });
});
const adjust = wrap(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, "Invalid product ID");
  const old = await Product.findOne({ ...queryId(req), isActive: true }).select(
    "unit",
  );
  if (!old) return fail(res, 404, "Product not found");
  const { deltaMilli, reason } = adjustment(req.body, old.unit);
  const guard =
    deltaMilli < 0 ? { $gte: -deltaMilli } : { $lte: MAX_STOCK - deltaMilli };
  const product = await Product.findOneAndUpdate(
    { ...queryId(req), isActive: true, stockMilli: guard },
    {
      $inc: { stockMilli: deltaMilli },
      $push: {
        movements: {
          $each: [
            { deltaMilli, reason, at: new Date(), actorId: req.user._id },
          ],
          $slice: -100,
        },
      },
    },
    { new: true },
  );
  if (!product)
    return fail(
      res,
      409,
      "Insufficient stock, stock limit reached, or product archived",
    );
  res.json({ success: true, product });
});
const archive = wrap(async (req, res) => {
  if (!validId(req.params.id) || typeof req.body?.isActive !== "boolean")
    return fail(res, 400, "Invalid status");
  const product = await Product.findOneAndUpdate(
    queryId(req),
    { $set: { isActive: req.body.isActive } },
    { new: true },
  );
  if (!product) return fail(res, 404, "Product not found");
  res.json({ success: true, product });
});
module.exports = {
  requireStore,
  list,
  get,
  barcode,
  create,
  update,
  adjust,
  archive,
};
