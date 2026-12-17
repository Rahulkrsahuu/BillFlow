const { createHash, createHmac, randomBytes, randomInt } = require("node:crypto");
const EmailChallenge = require("../models/EmailChallenge");

const codeLifetime = 10 * 60_000;
const resendDelay = 60_000;
const requestLifetime = 30 * 60_000;
const maxAttempts = 5;
const resetPurpose = "password-reset";

class OtpError extends Error {
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

const invalidCode = () => new OtpError(400, "INVALID_OTP", "Code is invalid or expired. Request a new code.");
const cooldown = () => new OtpError(429, "OTP_COOLDOWN", "Wait before requesting another code.");
const unavailable = () => new OtpError(503, "EMAIL_UNAVAILABLE", "Verification email could not be sent. Try again later.");
const tokenOk = (value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const hashToken = (value) => createHash("sha256").update(value).digest("hex");

function mailConfig() {
    const { RESEND_API_KEY: apiKey, OTP_FROM_EMAIL: from, OTP_SECRET: secret } = process.env;
    if (!apiKey || !from || !secret || !/^[0-9a-f]{64}$/i.test(secret)) throw unavailable();
    return { apiKey, from, secret };
}

function hashCode(secret, tokenHash, code) {
    return createHmac("sha256", Buffer.from(secret, "hex")).update(tokenHash + ":" + code).digest("hex");
}

async function deliver(email, code, { apiKey, from }, tokenHash, codeHash, purpose) {
    try {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
            body: JSON.stringify({
                from,
                to: [email],
                subject: purpose === resetPurpose ? "Your BillFlow password reset code" : "Your BillFlow verification code",
                text: (purpose === resetPurpose ? "Your BillFlow password reset code is " : "Your BillFlow verification code is ") + code + ". It expires in 10 minutes. If you didn't request it, you can ignore this email. Never share this code."
            }),
            signal: AbortSignal.timeout(8000)
        });
        if (!response.ok) throw unavailable();
    } catch {
        // Never log the address, provider payload, or code, even on errors.
        await EmailChallenge.updateOne({ tokenHash, codeHash }, { $set: { expiresAt: new Date() }, $unset: { codeHash: 1 } });
        throw unavailable();
    }
}

function freshCode(config, tokenHash, now) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    return {
        code,
        fields: {
            codeHash: hashCode(config.secret, tokenHash, code),
            attempts: 0,
            expiresAt: new Date(+now + codeLifetime),
            nextSendAt: new Date(+now + resendDelay)
        }
    };
}

function dispatch(email, code, cfg, tokenHash, codeHash, purpose, userId) {
    if (purpose !== resetPurpose) return deliver(email, code, cfg, tokenHash, codeHash, purpose);
    // Always return the same reset response without waiting on external delivery.
    // Missing/inactive accounts get indistinguishable challenges but no email.
    if (userId) void deliver(email, code, cfg, tokenHash, codeHash, purpose).catch(() => {});
}

async function begin(email, { purpose, name, passwordHash, userId, authVersion }) {
    const cfg = mailConfig();
    const now = new Date();
    const challenge = randomBytes(32).toString("hex");
    const tokenHash = hashToken(challenge);
    const { code, fields } = freshCode(cfg, tokenHash, now);
    // Replacement is atomic. The duplicate-key path also covers concurrent first requests.
    const $set = { ...fields, email, tokenHash, purpose, purgeAt: new Date(+now + requestLifetime) };
    const $unset = { consumedAt: 1 };
    for (const [key, value] of Object.entries({ name, passwordHash, userId, authVersion })) {
        if (value === undefined) $unset[key] = 1;
        else $set[key] = value;
    }
    try {
        await EmailChallenge.findOneAndUpdate(
            { _id: purpose === resetPurpose ? "reset:" + email : email, nextSendAt: { $lte: now } },
            { $set, $unset },
            { upsert: true }
        );
    } catch (error) {
        if (error.code === 11000) throw cooldown();
        throw error;
    }
    await dispatch(email, code, cfg, tokenHash, fields.codeHash, purpose, userId);
    return challenge;
}

async function resend(challenge) {
    if (!tokenOk(challenge)) throw invalidCode();
    const cfg = mailConfig();
    const now = new Date();
    const tokenHash = hashToken(challenge);
    const { code, fields } = freshCode(cfg, tokenHash, now);
    const pending = { tokenHash, consumedAt: { $exists: false }, purgeAt: { $gt: now } };
    const updated = await EmailChallenge.findOneAndUpdate(
        { ...pending, nextSendAt: { $lte: now } },
        { $set: { ...fields, purgeAt: new Date(+now + requestLifetime) } },
        { returnDocument: "after" }
    );
    if (!updated) {
        if (await EmailChallenge.exists(pending)) throw cooldown();
        throw invalidCode();
    }
    await dispatch(updated.email || updated._id, code, cfg, tokenHash, fields.codeHash, updated.purpose, updated.userId);
}

async function consume(challenge, code, passwordReset = false) {
    if (!tokenOk(challenge) || typeof code !== "string" || !/^\d{6}$/.test(code)) throw invalidCode();
    const { secret } = mailConfig();
    const now = new Date();
    const tokenHash = hashToken(challenge);
    const codeHash = hashCode(secret, tokenHash, code);
    const pending = { tokenHash, purgeAt: { $gt: now }, consumedAt: { $exists: false },
        expiresAt: { $gt: now }, attempts: { $lt: maxAttempts },
        purpose: passwordReset ? resetPurpose : { $in: ["register", "login"] } };
    const result = await EmailChallenge.findOneAndUpdate(
        { ...pending, codeHash },
        { $set: { consumedAt: now }, $unset: { codeHash: 1, passwordHash: 1, name: 1, userId: 1, authVersion: 1 } },
        { returnDocument: "before" }
    );
    if (result) return result;
    await EmailChallenge.updateOne({ ...pending, codeHash: { $exists: true, $ne: codeHash } }, { $inc: { attempts: 1 } });
    throw invalidCode();
}

module.exports = { begin, resend, consume, OtpError };
