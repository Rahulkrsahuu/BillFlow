const jwt = require("jsonwebtoken");
const Session = require("../models/Session");

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
};

const createSession = async (user, req, res) => {

    const session = await Session.create({
        userId: user._id,
        authVersion: user.authVersion,
        device: (
            req.get("user-agent") || "Unknown"
        ).slice(0, 300),

        expiresAt: new Date(
            Date.now() + SESSION_DURATION
        )
    });

    const token = jwt.sign(
        {
            sub: user._id.toString(),
            sid: session._id.toString()
        },
        process.env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: "7d",
            issuer: "billflow",
            audience: "billflow-app"
        }
    );

    res.cookie("billflow_token", token, {
        ...cookieOptions,
        maxAge: SESSION_DURATION
    });
};

module.exports = {
    createSession,
    cookieOptions
};