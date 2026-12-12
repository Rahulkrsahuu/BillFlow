const Store = require("../models/Store");
const { validate, types } = require("../validators/storeSettings");
const createStore = async (req, res, next) => {
  try {
    const { name, businessType, phone = "", address = "" } = req.body || {};
    if (req.user.role !== "owner")
      return res
        .status(403)
        .json({ success: false, message: "Access denied." });
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 120 ||
      !types.includes(businessType) ||
      typeof phone !== "string" ||
      phone.length > 25 ||
      typeof address !== "string" ||
      address.length > 500
    )
      return res
        .status(400)
        .json({ success: false, message: "Invalid business details." });
    const store = await Store.findOneAndUpdate(
      { ownerId: req.user._id },
      {
        $setOnInsert: {
          ownerId: req.user._id,
          name: name.trim(),
          businessType,
          phone: phone.trim(),
          address: address.trim(),
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
    res.json({ success: true, store });
  } catch (e) {
    next(e);
  }
};
const getStore = async (req, res, next) => {
  try {
    const store = await Store.findOne({ ownerId: req.user._id });
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });
    res.json({ success: true, store });
  } catch (e) {
    next(e);
  }
};
const updateSettings = async (req, res, next) => {
  try {
    if (req.user.role !== "owner")
      return res
        .status(403)
        .json({ success: false, message: "Access denied." });
    const section = req.params.section;
    const { version, settings } = req.body || {};
    if (typeof version !== "string" || !Number.isFinite(Date.parse(version)))
      return res
        .status(400)
        .json({ success: false, message: "Invalid settings version." });
    let data;
    try {
      data = validate(section, settings);
    } catch (e) {
      if (e.status === 400)
        return res.status(400).json({ success: false, message: e.message });
      throw e;
    }
    const prefix = {
      tax: "taxSettings",
      invoice: "invoiceSettings",
      payment: "paymentSettings",
    }[section];
    const changes =
      section === "profile"
        ? data
        : Object.fromEntries(
            Object.entries(data).map(([k, v]) => [`${prefix}.${k}`, v]),
          );
    const store = await Store.findOneAndUpdate(
      { ownerId: req.user._id, updatedAt: new Date(version) },
      { $set: changes },
      { new: true, runValidators: true },
    );
    if (!store)
      return res
        .status(409)
        .json({
          success: false,
          message: "Settings changed elsewhere. Reload before saving.",
        });
    res.json({ success: true, store });
  } catch (e) {
    next(e);
  }
};
module.exports = { createStore, getStore, updateSettings };
