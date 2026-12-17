const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    authVersion: String,

    device: {
        type: String,
        default: "Unknown device"
    },

    expiresAt: {
        type: Date,
        required: true,
        expires: 0
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "Session",
    sessionSchema
);