const mongoose = require("mongoose");
const schema = new mongoose.Schema(
  {
    storeId: { type: mongoose.Schema.Types.ObjectId, required: true },
    cartId: { type: mongoose.Schema.Types.ObjectId, required: true },
    cartRevision: { type: Number, required: true },
    checkoutId: { type: String, required: true },
    requestHash: { type: String, required: true, select: false },
    number: { type: String, required: true },
    fiscalYear: { type: Number, required: true },
    issuedAt: { type: Date, required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, required: true },
    documentType: {
      type: String,
      enum: ["tax-invoice", "bill-of-supply", "receipt"],
      required: true,
    },
    business: { type: mongoose.Schema.Types.Mixed, required: true },
    customer: { type: mongoose.Schema.Types.Mixed, required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId },
    creditPaise: { type: Number, default: 0, min: 0 },
    billing: { type: mongoose.Schema.Types.Mixed, required: true },
    payments: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: { type: String, default: "recorded" },
  },
  { timestamps: true },
);
schema.index({ storeId: 1, checkoutId: 1 }, { unique: true });
schema.index({ storeId: 1, cartId: 1, cartRevision: 1 }, { unique: true });
schema.index({ storeId: 1, fiscalYear: 1, number: 1 }, { unique: true });
schema.index({ storeId: 1, issuedAt: -1 });
schema.index({ storeId: 1, customerId: 1, issuedAt: -1 });
module.exports = mongoose.model("Invoice", schema);
