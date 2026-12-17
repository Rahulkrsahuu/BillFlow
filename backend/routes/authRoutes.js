const express = require("express");

const {
    rateLimit
} = require("express-rate-limit");

const {
    register,
    login,
    verifyEmailCode,
    resendEmailCode,
    getMe,
    logout
} = require("../controllers/authController");

const requireAuth =
    require("../middleware/authMiddleware");

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Try again later."
    }
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/otp/verify", authLimiter, verifyEmailCode);
router.post("/otp/resend", authLimiter, resendEmailCode);

router.get("/me", requireAuth, getMe);
router.post("/logout", requireAuth, logout);

module.exports = router;