
const validateEnv = () => {
    const requiredVariables = ["MONGO_URI"];

    const missingVariables = requiredVariables.filter(
        (variable) => !process.env[variable]
    );

    if (missingVariables.length > 0) {
        throw new Error(
            `Missing environment variables: ${missingVariables.join(", ")}`
        );
    }

    const port = Number(process.env.PORT || 5000);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("PORT must be a valid port number");
    }

    if (!["development", "production", "test"].includes(
        process.env.NODE_ENV || "development"
    )) {
        throw new Error("Invalid NODE_ENV value");
    }

    return {
        port,
        nodeEnv: process.env.NODE_ENV || "development"
    };
};

module.exports = validateEnv;
