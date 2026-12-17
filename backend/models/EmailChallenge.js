const mongoose = require("mongoose");

const schema = new mongoose.Schema({
    _id: { type: String, required: true }, // one auth challenge and one reset challenge per address
    email: String,
    tokenHash: { type: String, required: true, unique: true },
    purpose: { type: String, enum: ["register", "login", "password-reset"], required: true },
    name: String,
    passwordHash: String,
    userId: mongoose.Schema.Types.ObjectId,
    authVersion: String,
    codeHash: String,
    attempts: { type: Number, required: true },
    consumedAt: Date,
    expiresAt: { type: Date, required: true },
    nextSendAt: { type: Date, required: true },
    purgeAt: { type: Date, required: true }
}, { versionKey: false });

schema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("EmailChallenge", schema);
