const supportedLanguages = require("../utils/languages");
const types = [
  "supermarket",
  "grocery",
  "pharmacy",
  "fashion",
  "electronics",
  "restaurant",
  "other",
];
const templates = [
  "minimal",
  "modern",
  "corporate",
  "thermal",
  "luxury",
  "digital",
];
function invalid(message) {
  const e = new Error(message);
  e.status = 400;
  throw e;
}
function str(v, max, label, required = false) {
  if (typeof v !== "string" || v.trim().length > max || (required && !v.trim()))
    invalid(`Invalid ${label}.`);
  return v.trim();
}
function one(v, choices, label) {
  if (!choices.includes(v)) invalid(`Invalid ${label}.`);
  return v;
}
function bool(v, label) {
  if (typeof v !== "boolean") invalid(`Invalid ${label}.`);
  return v;
}
function validate(section, b) {
  if (!b || typeof b !== "object" || Array.isArray(b))
    invalid("Invalid settings.");
  if (section === "profile") {
    const p = {
      name: str(b.name, 120, "name", true),
      businessType: one(b.businessType, types, "business type"),
      phone: str(b.phone, 25, "phone"),
      address: str(b.address, 500, "address"),
      email: str(b.email, 254, "email"),
      website: str(b.website, 250, "website"),
      state: str(b.state, 80, "state"),
      logo: str(b.logo, 350000, "logo"),
    };
    if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))
      invalid("Invalid email.");
    if (p.website) {
      try {
        const u = new URL(p.website);
        if (!["http:", "https:"].includes(u.protocol)) throw Error();
      } catch {
        invalid("Website must start with http:// or https://.");
      }
    }
    if (p.logo) {
      const m = p.logo.match(/^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/);
      if (!m) invalid("Logo must be PNG.");
      const bytes = Buffer.from(m[1], "base64");
      if (
        bytes.length > 250000 ||
        bytes.length < 24 ||
        bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
        bytes.subarray(12, 16).toString() !== "IHDR" ||
        bytes.readUInt32BE(16) > 512 ||
        bytes.readUInt32BE(20) > 512 ||
        !bytes.readUInt32BE(16) ||
        !bytes.readUInt32BE(20)
      )
        invalid("Invalid logo size or format.");
    }
    return p;
  }
  if (section === "tax") {
    const registrationType = one(
      b.registrationType,
      ["none", "regular", "composition"],
      "registration type",
    );
    let gstin = str(b.gstin, 15, "GSTIN").toUpperCase();
    if (registrationType === "none") gstin = "";
    else if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin))
      invalid("Enter a valid GSTIN format.");
    if (
      typeof b.defaultRate !== "number" ||
      !Number.isFinite(b.defaultRate) ||
      b.defaultRate < 0 ||
      b.defaultRate > 100
    )
      invalid("Invalid tax rate.");
    return {
      registrationType,
      gstin,
      pricingType: one(
        b.pricingType,
        ["inclusive", "exclusive"],
        "pricing type",
      ),
      defaultRate: registrationType === "regular" ? b.defaultRate : 0,
    };
  }
  if (section === "invoice") {
    const p = {
      prefix: str(b.prefix, 8, "prefix", true),
      template: one(b.template, templates, "template"),
      brandColor: str(b.brandColor, 7, "color"),
      language: one(b.language, supportedLanguages, "language"),
      footer: str(b.footer, 300, "footer"),
      terms: str(b.terms, 1000, "terms"),
      paperSize: one(b.paperSize, ["A4", "58mm", "80mm"], "paper size"),
      roundOff: bool(b.roundOff, "rounding"),
      showLogo: bool(b.showLogo, "show logo"),
      showPaymentDetails: bool(b.showPaymentDetails, "payment details"),
    };
    if (
      !/^[A-Za-z0-9-]+$/.test(p.prefix) ||
      !/^#[0-9a-f]{6}$/i.test(p.brandColor)
    )
      invalid("Invalid prefix or color.");
    if (
      (p.template === "thermal" && p.paperSize === "A4") ||
      (p.template !== "thermal" && p.paperSize !== "A4")
    )
      invalid("Choose a matching template and paper size.");
    return p;
  }
  if (section === "payment") {
    const p = {
      cash: bool(b.cash, "cash"),
      upi: bool(b.upi, "UPI"),
      card: bool(b.card, "card"),
      credit: bool(b.credit, "credit"),
      upiId: str(b.upiId, 100, "UPI ID"),
      bankName: str(b.bankName, 100, "bank name"),
      accountName: str(b.accountName, 120, "account holder"),
      accountNumber: str(b.accountNumber, 34, "account number"),
      ifsc: str(b.ifsc, 11, "IFSC").toUpperCase(),
    };
    if (!p.cash && !p.upi && !p.card && !p.credit)
      invalid("Enable at least one payment method.");
    if (p.upiId && !/^[\w.\-]+@[\w.\-]+$/.test(p.upiId))
      invalid("Invalid UPI ID format.");
    if (p.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(p.ifsc))
      invalid("Invalid IFSC format.");
    if (p.accountNumber && !/^\d{6,34}$/.test(p.accountNumber))
      invalid("Invalid account number.");
    return p;
  }
  invalid("Unknown settings section.");
}
module.exports = { validate, types };
