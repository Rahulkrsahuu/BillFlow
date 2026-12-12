const mongoose = require("mongoose");
const line = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Product",
    },
    name: String,
    barcode: String,
    unit: String,
    quantityMilli: Number,
    sellingPricePaise: Number,
    taxRateBp: Number,
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      unique: true,
    },
    revision: { type: Number, default: 0 },
    lines: { type: [line], default: [] },
    recentOps: { type: [String], default: [] },
  },
  { timestamps: true },
);
module.exports = mongoose.model("Cart", schema);
