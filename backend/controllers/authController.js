const bcrypt = require("bcryptjs");
const { randomUUID } = require("node:crypto");
const emailOtp = require("../services/emailOtp");

const User = require("../models/User");
const Store = require("../models/Store");
const Session = require("../models/Session");

const {
    createSession,
    cookieOptions
} = require("../services/sessionService");

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    preferences: user.preferences
});

const otpFailure = (error, res, next) => {
    if (!(error instanceof emailOtp.OtpError)) return next(error);
    return res.status(error.status).json({
        success: false, code: error.code, message: error.message
    });
};

const accountData = async (user) => ({
    user: publicUser(user),
    store: await Store.findOne({
        ownerId: user._id
    })
});


// REGISTER

const register = async (req, res, next) => {

    try {

        const {
            name,
            email,
            password
        } = req.body || {};

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const normalizedEmail =
            email.trim().toLowerCase();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            !name.trim() ||
            name.trim().length > 80 ||
            normalizedEmail.length > 254 ||
            !emailRegex.test(normalizedEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter valid name and email."
            });
        }

        if (
            password.length < 12 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Password must be at least 12 characters and at most 72 UTF-8 bytes."
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Account already exists."
            });
        }

        const hashedPassword =
            await bcrypt.hash(password, 12);

        const challenge = await emailOtp.begin(normalizedEmail, {
            purpose: "register",
            name: name.trim(),
            passwordHash: hashedPassword
        });

        res.status(202).json({ success: true, verificationRequired: true, challenge });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Account already exists."
            });
        }

        return otpFailure(error, res, next);
    }
};


// LOGIN

const login = async (req, res, next) => {

    try {

        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            email.length > 254 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid login details."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        const validPassword = user
            ? await bcrypt.compare(
                password,
                user.password
            )
            : false;

        if (!user || !validPassword || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const challenge = await emailOtp.begin(user.email, {
            purpose: "login", userId: user._id, authVersion: user.authVersion ?? null
        });

        res.status(202).json({ success: true, verificationRequired: true, challenge });

    } catch (error) {
        return otpFailure(error, res, next);
    }
};

const resendEmailCode = async (req, res, next) => {
    try {
        await emailOtp.resend(req.body?.challenge);
        res.status(202).json({ success: true });
    } catch (error) {
        return otpFailure(error, res, next);
    }
};

const verifyEmailCode = async (req, res, next) => {
    try {
        const { challenge, code } = req.body || {};
        const pending = await emailOtp.consume(challenge, code);
        const now = new Date();
        let user;

        if (pending.purpose === "register") {
            user = await User.create({
                name: pending.name,
                email: pending._id,
                password: pending.passwordHash,
                emailVerifiedAt: now
            });
        } else {
            user = await User.findOneAndUpdate(
                { _id: pending.userId, email: pending._id, isActive: true, authVersion: pending.authVersion ?? null },
                { $set: { emailVerifiedAt: now } },
                { returnDocument: "after" }
            );
            if (!user) return res.status(401).json({ success: false, code: "INVALID_OTP" });
        }

        const data = await accountData(user);
        await createSession(user, req, res);
        return res.status(pending.purpose === "register" ? 201 : 200).json({ success: true, ...data });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "Account already exists." });
        }
        return otpFailure(error, res, next);
    }
};


const requestPasswordReset = async (req, res, next) => {
    try {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ success: false, message: "Enter a valid email address." });
        }
        const user = await User.findOne({ email, isActive: true }).select("_id authVersion").lean();
        const challenge = await emailOtp.begin(email, {
            purpose: "password-reset", userId: user?._id, authVersion: user?.authVersion ?? null
        });
        return res.status(202).json({
            success: true, challenge,
            message: "If an active account matches the address, we sent a reset code."
        });
    } catch (error) {
        return otpFailure(error, res, next);
    }
};

const resetPassword = async (req, res, next) => {
    try {
        const { challenge, code, password } = req.body || {};
        if (typeof password !== "string" || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({ success: false, code: "INVALID_PASSWORD" });
        }
        const pending = await emailOtp.consume(challenge, code, true);
        if (!pending.userId) return res.status(400).json({ success: false, code: "INVALID_OTP" });
        const hashedPassword = await bcrypt.hash(password, 12);
        const result = await User.updateOne(
            { _id: pending.userId, email: pending.email, isActive: true, authVersion: pending.authVersion ?? null },
            { $set: { password: hashedPassword, authVersion: randomUUID(), emailVerifiedAt: new Date() } }
        );
        if (!result.modifiedCount) return res.status(400).json({ success: false, code: "INVALID_OTP" });
        res.clearCookie("billflow_token", cookieOptions);
        return res.json({ success: true, message: "Password reset. Sign in with your new password." });
    } catch (error) {
        return otpFailure(error, res, next);
    }
};


// CURRENT USER

const getMe = async (req, res, next) => {

    try {

        const data = await accountData(req.user);

        res.json({
            success: true,
            ...data
        });

    } catch (error) {
        next(error);
    }
};


// LOGOUT

const logout = async (req, res, next) => {

    try {

        await Session.deleteOne({
            _id: req.sessionId,
            userId: req.user._id
        });

        res.clearCookie(
            "billflow_token",
            cookieOptions
        );

        res.json({
            success: true,
            message: "Logged out successfully."
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    register,
    login,
    verifyEmailCode,
    resendEmailCode,
    requestPasswordReset,
    resetPassword,
    getMe,
    logout
};