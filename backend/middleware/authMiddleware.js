const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Session = require("../models/Session");

const requireAuth = async (req, res, next) => {

    const unauthorized = () => {
        return res.status(401).json({
            success: false,
            message: "Please login to continue."
        });
    };

    const token = req.cookies.billflow_token;

    if (!token) {
        return unauthorized();
    }

    let decoded;

    try {

        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"],
                issuer: "billflow",
                audience: "billflow-app"
            }
        );

    } catch {
        return unauthorized();
    }

    try {

        const session = await Session.findOne({
            _id: decoded.sid,
            userId: decoded.sub,
            expiresAt: { $gt: new Date() }
        });

        if (!session) {
            return unauthorized();
        }

        const user = await User.findById(
            decoded.sub
        );

        if (!user || !user.isActive || (user.authVersion ?? null) !== (session.authVersion ?? null)) {
            return unauthorized();
        }

        req.user = user;
        req.sessionId = session._id;

        next();

    } catch (error) {
        next(error);
    }
};

module.exports = requireAuth;