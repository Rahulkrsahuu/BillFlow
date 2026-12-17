const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const User = require("../models/User");
const Store = require("../models/Store");
const Session = require("../models/Session");
const EmailChallenge = require("../models/EmailChallenge");
const routes = require("../routes/authRoutes");

const uri = process.env.BILLFLOW_TEST_MONGO_URI;

test("email OTP gates real signup and login HTTP routes", { skip: !uri }, async () => {
    assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+(?:\/)?$/);
    process.env.JWT_SECRET = randomBytes(48).toString("hex");
    process.env.OTP_SECRET = randomBytes(32).toString("hex");
    process.env.RESEND_API_KEY = "integration-test-only";
    process.env.OTP_FROM_EMAIL = "BillFlow <verify@example.test>";
    await mongoose.connect(uri, { dbName: "billflow_otp_test_" + randomBytes(8).toString("hex") });
    const mail = [];
    let providerUp = true;
    const realFetch = global.fetch;
    global.fetch = async (url, opts) => {
        if (url !== "https://api.resend.com/emails") return realFetch(url, opts);
        const parsed = JSON.parse(opts.body);
        if (!providerUp) return new Response(null, { status: 503 });
        const code = /code is (\d{6})\./.exec(parsed.text)?.[1];
        assert.match(code, /^\d{6}$/);
        mail.push({ email: parsed.to[0], code });
        return new Response(null, { status: 200 });
    };

    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/auth", routes);
    const listener = app.listen(0, "127.0.0.1");

    try {
        await Promise.all([User, Store, Session, EmailChallenge].map((model) => model.init()));
        if (!listener.listening) await new Promise((resolve) => listener.once("listening", resolve));
        const base = "http://127.0.0.1:" + listener.address().port + "/api/auth";
        const call = async (path, values, cookie) => {
            const response = await realFetch(base + path, {
                method: values ? "POST" : "GET",
                headers: values ? { "Content-Type": "application/json" } : cookie ? { Cookie: cookie } : {},
                body: values ? JSON.stringify(values) : undefined
            });
            return { status: response.status, cookie: response.headers.get("set-cookie"), data: await response.json() };
        };
        const password = "test-password-54321";
        const email = "owner@example.test";

        providerUp = false;
        assert.equal((await call("/register", { name: "Test", email: "delivery@example.test", password })).status, 503);
        assert.equal(await User.countDocuments(), 0);
        assert.equal(await Session.countDocuments(), 0);
        providerUp = true;

        const start = await call("/register", { name: "Test Owner", email: email.toUpperCase(), password });
        assert.equal(start.status, 202);
        assert.equal(start.cookie, null);
        assert.equal(start.data.user, undefined);
        assert.equal(start.data.code, undefined);
        assert.equal(await User.countDocuments(), 0);
        assert.equal(await Session.countDocuments(), 0);
        const challenge = start.data.challenge;
        const initialCode = mail.at(-1).code;
        assert.equal(mail.at(-1).email, email);
        const saved = await EmailChallenge.findById(email).lean();
        assert.notEqual(saved.codeHash, initialCode);
        assert.notEqual(saved.tokenHash, challenge);
        assert.notEqual(saved.passwordHash, password);
        assert.equal((await call("/otp/resend", { challenge })).status, 429);
        assert.equal((await call("/otp/verify", { challenge: "a".repeat(64), code: initialCode })).status, 400);

        const wrong = initialCode === "000000" ? "111111" : "000000";
        for (let i = 0; i < 5; i++) {
            assert.equal((await call("/otp/verify", { challenge, code: wrong })).status, 400);
        }
        assert.equal((await call("/otp/verify", { challenge, code: initialCode })).status, 400);
        assert.equal(await Session.countDocuments(), 0);
        await EmailChallenge.updateOne({ _id: email }, { nextSendAt: new Date(0) });
        assert.equal((await call("/otp/resend", { challenge })).status, 202);
        const resent = mail.at(-1).code;
        if (initialCode !== resent) {
            assert.equal((await call("/otp/verify", { challenge, code: initialCode })).status, 400);
        }
        const outcomes = await Promise.all([
            call("/otp/verify", { challenge, code: resent }),
            call("/otp/verify", { challenge, code: resent })
        ]);
        assert.deepEqual(outcomes.map((outcome) => outcome.status).sort(), [201, 400]);
        const created = outcomes.find((outcome) => outcome.status === 201);
        assert.match(created.cookie, /HttpOnly/);
        assert.equal(created.data.user.email, email);
        assert.equal(await Session.countDocuments(), 1);
        assert.ok((await User.findOne({ email })).emailVerifiedAt instanceof Date);
        assert.ok(!(await EmailChallenge.findById(email)).passwordHash);
        assert.equal((await call("/me", null, created.cookie.split(";")[0])).status, 200);
        await EmailChallenge.updateOne({ _id: email }, { nextSendAt: new Date(0) });

        const before = mail.length;
        assert.equal((await call("/login", { email, password: "incorrect" })).status, 401);
        assert.equal(mail.length, before);
        const login = await call("/login", { email, password });
        assert.equal(login.status, 202);
        assert.equal(login.cookie, null);
        assert.equal(await Session.countDocuments(), 1);
        await EmailChallenge.updateOne({ _id: email }, { expiresAt: new Date(0) });
        assert.equal((await call("/otp/verify", { challenge: login.data.challenge, code: mail.at(-1).code })).status, 400);
        await EmailChallenge.updateOne({ _id: email }, { nextSendAt: new Date(0) });
        assert.equal((await call("/otp/resend", { challenge: login.data.challenge })).status, 202);
        const signedIn = await call("/otp/verify", { challenge: login.data.challenge, code: mail.at(-1).code });
        assert.equal(signedIn.status, 200);
        assert.equal(signedIn.data.user.id, created.data.user.id);
        assert.equal(await User.countDocuments(), 1);
        assert.equal(await Session.countDocuments(), 2);
    } finally {
        global.fetch = realFetch;
        await new Promise((resolve) => listener.close(resolve));
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    }
});
