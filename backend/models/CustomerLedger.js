const mongoose = require("mongoose");
const schema = new mongoose.Schema(
  {
    storeId: { type: mongoose.Schema.Types.ObjectId, required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, required: true },
    kind: { type: String, enum: ["sale", "repayment"], required: true },
    amountPaise: { type: Number, required: true },
    balanceAfterPaise: { type: Number, required: true },
    invoiceId: mongoose.Schema.Types.ObjectId,
    invoiceNumber: String,
    operationId: { type: String, required: true },
    requestHash: { type: String, select: false },
    payment: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true },
);
schema.index({ storeId: 1, operationId: 1 }, { unique: true });
schema.index({ storeId: 1, customerId: 1, createdAt: -1, _id: -1 });
module.exports = mongoose.model("CustomerLedger", schema);
