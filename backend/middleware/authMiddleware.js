
const jwt = require("jsonwebtoken");
const jwtConfig = require("../config/jwt");
const User = require("../modules/auth/models/userModel");
const AppError = require("../shared/utils/AppError");

const protect = async (req, res, next) => {
    try {
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return next(
                new AppError("Authentication required. Please login.", 401)
            );
        }

        if (!jwtConfig.secret) {
            return next(
                new AppError("JWT configuration is missing.", 500)
            );
        }

        const decoded = jwt.verify(token, jwtConfig.secret);

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return next(
                new AppError("User associated with this token no longer exists.", 401)
            );
        }

        if (user.isActive === false) {
            return next(
                new AppError("Your account has been deactivated.", 403)
            );
        }

        req.user = user;

        next();
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return next(new AppError("Session expired. Please login again.", 401));
        }

        if (error.name === "JsonWebTokenError") {
            return next(new AppError("Invalid authentication token.", 401));
        }

        next(error);
    }
};

module.exports = { protect };
