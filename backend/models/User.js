const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    authVersion: String,

    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        select: false
    },

    emailVerifiedAt: Date,

    role: {
        type: String,
        enum: ["owner", "admin", "manager", "cashier"],
        default: "owner"
    },

    preferences: {
        theme: {
            type: String,
            enum: ["light", "dark", "system"],
            default: "system"
        },

        language: {
            type: String,
            default: "en"
        }
    },

    isActive: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("User", userSchema);