
const jwt = require("jsonwebtoken");
const jwtConfig = require("../../config/jwt");

const generateToken = (userId) => {
    if (!jwtConfig.secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        { id: userId },
        jwtConfig.secret,
        { expiresIn: jwtConfig.expiresIn }
    );
};

module.exports = generateToken;
