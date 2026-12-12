const bcrypt = require("bcryptjs");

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

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

        await createSession(user, req, res);

        res.status(201).json({
            success: true,
            message: "Account created successfully.",
            user: publicUser(user),
            store: null
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Account already exists."
            });
        }

        next(error);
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

        const data = await accountData(user);

        await createSession(user, req, res);

        res.status(200).json({
            success: true,
            message: "Login successful.",
            ...data
        });

    } catch (error) {
        next(error);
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
    getMe,
    logout
};