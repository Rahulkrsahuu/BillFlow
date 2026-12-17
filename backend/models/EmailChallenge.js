const mongoose = require("mongoose");

const schema = new mongoose.Schema({
    _id: { type: String, required: true }, // normalized email; one active code per address
    tokenHash: { type: String, required: true, unique: true },
    purpose: { type: String, enum: ["register", "login"], required: true },
    name: String,
    passwordHash: String,
    userId: mongoose.Schema.Types.ObjectId,
    codeHash: String,
    attempts: { type: Number, required: true },
    consumedAt: Date,
    expiresAt: { type: Date, required: true },
    nextSendAt: { type: Date, required: true },
    purgeAt: { type: Date, required: true }
}, { versionKey: false });

schema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("EmailChallenge", schema);
