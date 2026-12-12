const mongoose = require("mongoose");
const { MAX_STOCK } = require("../validators/product");
const movement = new mongoose.Schema(
  {
    deltaMilli: { type: Number, required: true },
    reason: { type: String, required: true },
    at: { type: Date, required: true },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },
    name: { type: String, required: true, maxlength: 120 },
    category: { type: String, default: "" },
    sku: { type: String, required: true },
    barcode: { type: String, required: true },
    unit: {
      type: String,
      enum: ["pcs", "kg", "g", "l", "ml", "m", "box", "pack"],
      required: true,
    },
    purchasePricePaise: { type: Number, min: 0, required: true },
    sellingPricePaise: { type: Number, min: 0, required: true },
    mrpPaise: { type: Number, min: 0, default: null },
    taxRateBp: { type: Number, min: 0, max: 10000, default: 0 },
    hsn: String,
    stockMilli: { type: Number, min: 0, max: MAX_STOCK, default: 0 },
    lowStockMilli: { type: Number, min: 0, max: MAX_STOCK, default: 0 },
    batch: String,
    expiry: String,
    image: String,
    isActive: { type: Boolean, default: true },
    movements: { type: [movement], default: [] },
  },
  { timestamps: true },
);
schema.index({ storeId: 1, barcode: 1 }, { unique: true });
schema.index({ storeId: 1, sku: 1 }, { unique: true });
schema.index({ storeId: 1, isActive: 1, name: 1, _id: 1 });
module.exports = mongoose.model("Product", schema);
