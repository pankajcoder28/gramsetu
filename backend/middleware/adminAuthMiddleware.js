
const ROLES = require("../shared/constants/roles");

const adminAuthMiddleware = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    if (req.user.role !== ROLES.ADMIN) {
        return res.status(403).json({
            success: false,
            message: "Admin access only",
        });
    }

    if (req.user.isEmailVerified !== true) {
        return res.status(403).json({
            success: false,
            message: "Please verify your admin email first",
        });
    }

    next();
};

module.exports = adminAuthMiddleware;
