const mongoose = require("mongoose");
const { MAX } = require("../utils/credit");
const schema = new mongoose.Schema(
  {
    storeId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    phoneKey: { type: String, required: true, select: false },
    address: { type: String, default: "" },
    gstin: { type: String, default: "" },
    balancePaise: { type: Number, default: 0, min: 0, max: MAX },
    purchasePaise: { type: Number, default: 0, min: 0, max: MAX },
    purchaseCount: { type: Number, default: 0, min: 0 },
    repaidPaise: { type: Number, default: 0, min: 0, max: MAX },
  },
  { timestamps: true },
);
schema.index({ storeId: 1, phoneKey: 1 }, { unique: true });
schema.index({ storeId: 1, name: 1, _id: 1 });
module.exports = mongoose.model("Customer", schema);
