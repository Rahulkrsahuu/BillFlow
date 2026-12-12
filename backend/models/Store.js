const supportedLanguages = require("../utils/languages");
const mongoose = require("mongoose");
const text = (maxlength, value = "") => ({
  type: String,
  trim: true,
  maxlength,
  default: value,
});
const templates = [
  "minimal",
  "modern",
  "corporate",
  "thermal",
  "luxury",
  "digital",
];
const schema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    businessType: {
      type: String,
      enum: [
        "supermarket",
        "grocery",
        "pharmacy",
        "fashion",
        "electronics",
        "restaurant",
        "other",
      ],
      default: "other",
    },
    phone: text(25),
    address: text(500),
    logo: text(350000),
    email: text(254),
    website: text(250),
    state: text(80),
    currency: { type: String, enum: ["INR"], default: "INR" },
    taxSettings: {
      registrationType: {
        type: String,
        enum: ["none", "regular", "composition"],
        default: "none",
      },
      gstin: text(15),
      pricingType: {
        type: String,
        enum: ["inclusive", "exclusive"],
        default: "inclusive",
      },
      defaultRate: { type: Number, min: 0, max: 100, default: 0 },
    },
    invoiceSettings: {
      prefix: text(8, "INV"),
      template: { type: String, enum: templates, default: "modern" },
      brandColor: text(7, "#4F46E5"),
      language: { type: String, enum: supportedLanguages, default: "en" },
      footer: text(300, "We appreciate your visit. See you again!"),
      terms: text(1000),
      paperSize: { type: String, enum: ["A4", "58mm", "80mm"], default: "A4" },
      roundOff: { type: Boolean, default: false },
      showLogo: { type: Boolean, default: true },
      showPaymentDetails: { type: Boolean, default: true },
    },
    paymentSettings: {
      cash: { type: Boolean, default: true },
      upi: { type: Boolean, default: true },
      card: { type: Boolean, default: false },
      credit: { type: Boolean, default: false },
      upiId: text(100),
      bankName: text(100),
      accountName: text(120),
      accountNumber: text(34),
      ifsc: text(11),
    },
  },
  { timestamps: true },
);
module.exports = mongoose.model("Store", schema);
