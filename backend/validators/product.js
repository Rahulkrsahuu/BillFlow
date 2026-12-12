const crypto = require("node:crypto");
const units = ["pcs", "kg", "g", "l", "ml", "m", "box", "pack"];
const MAX_STOCK = 1_000_000_000_000;
function invalid(message) {
  const e = new Error(message);
  e.status = 400;
  throw e;
}
function text(v, label, max, required = false) {
  if (v === undefined && !required) return "";
  if (typeof v !== "string" || v.trim().length > max || (required && !v.trim()))
    invalid(`Invalid ${label}`);
  return v.trim();
}
function code(v, label) {
  const s = text(v, label, 64);
  if (s && !/^[A-Za-z0-9._-]+$/.test(s)) invalid(`Invalid ${label}`);
  return s;
}
function scaled(v, decimals, label, max) {
  if (typeof v !== "number" && typeof v !== "string")
    invalid(`Invalid ${label}`);
  const s = String(v).trim();
  if (!new RegExp(`^\\d+(?:\\.\\d{1,${decimals}})?$`).test(s))
    invalid(`Invalid ${label}`);
  const [a, b = ""] = s.split(".");
  const n = Number(a) * 10 ** decimals + Number(b.padEnd(decimals, "0"));
  if (!Number.isSafeInteger(n) || n < 0 || n > max) invalid(`Invalid ${label}`);
  return n;
}
function date(v) {
  if (v === undefined || v === "") return "";
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v))
    invalid("Invalid expiry date");
  const d = new Date(v + "T00:00:00Z");
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== v)
    invalid("Invalid expiry date");
  return v;
}
function qty(v, unit, label = "quantity") {
  const n = scaled(v, 3, label, MAX_STOCK);
  if (["pcs", "box", "pack"].includes(unit) && n % 1000)
    invalid("Whole units required");
  return n;
}
function productInput(b = {}, create = false, defaultRate = 0) {
  if (!b || typeof b !== "object" || Array.isArray(b))
    invalid("Invalid product");
  const unit = b.unit;
  if (!units.includes(unit)) invalid("Invalid unit");
  const sellingPricePaise = scaled(b.sellingPrice, 2, "selling price", 1e12);
  const purchasePricePaise = scaled(
    b.purchasePrice ?? 0,
    2,
    "purchase price",
    1e12,
  );
  const mrpPaise =
    b.mrp === "" || b.mrp === undefined || b.mrp === null
      ? null
      : scaled(b.mrp, 2, "MRP", 1e12);
  const taxRateBp = scaled(b.taxRate ?? defaultRate, 2, "tax rate", 10000);
  const image = text(b.image, "image", 150000);
  if (
    image &&
    !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image)
  )
    invalid("Invalid image");
  const hsn = text(b.hsn, "HSN", 8);
  if (hsn && !/^\d{4,8}$/.test(hsn)) invalid("Invalid HSN");
  const result = {
    name: text(b.name, "name", 120, true),
    category: text(b.category, "category", 80),
    sku: code(b.sku, "SKU").toUpperCase(),
    barcode: code(b.barcode, "barcode"),
    unit,
    purchasePricePaise,
    sellingPricePaise,
    mrpPaise,
    taxRateBp,
    hsn,
    lowStockMilli: qty(b.lowStock ?? 0, unit, "low stock"),
    batch: text(b.batch, "batch", 80),
    expiry: date(b.expiry),
    image,
  };
  if (create) {
    if (!result.barcode)
      result.barcode =
        "BF-" + crypto.randomBytes(9).toString("hex").toUpperCase();
    if (!result.sku)
      result.sku = "SKU-" + crypto.randomBytes(6).toString("hex").toUpperCase();
    result.stockMilli = qty(b.stock ?? 0, unit, "stock");
  } else if (!result.barcode || !result.sku)
    invalid("Barcode and SKU are required");
  return result;
}
function adjustment(b, unit) {
  if (!b || !["in", "out"].includes(b.direction))
    invalid("Invalid stock direction");
  const amount = qty(b.quantity, unit);
  if (!amount) invalid("Quantity must be positive");
  return {
    deltaMilli: b.direction === "in" ? amount : -amount,
    reason: text(b.reason, "reason", 160, true),
  };
}
function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
module.exports = { productInput, adjustment, qty, MAX_STOCK, escapeRegex };
