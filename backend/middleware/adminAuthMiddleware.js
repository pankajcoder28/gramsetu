
const ROLES = require("../shared/constants/roles");

const adminAuthMiddleware = (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        if (req.user.role !== ROLES.ADMIN) {
            return res.status(403).json({
                success: false,
                message: "Admin access denied",
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Admin authorization failed",
        });
    }
};

module.exports = adminAuthMiddleware;
