
const crypto = require("crypto");

const generateEmailVerificationToken = () => {
    const token = crypto.randomBytes(32).toString("hex");

    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    return {
        token,
        tokenHash,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    };
};

const hashEmailVerificationToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

module.exports = {
    generateEmailVerificationToken,
    hashEmailVerificationToken,
};
