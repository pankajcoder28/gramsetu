
require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/database");
const validateEnv = require("./config/env");

const startServer = async () => {
    try {
        const config = validateEnv();

        await connectDB();

        const server = app.listen(config.port, () => {
            console.log(
                `GramSetu server running on port ${config.port}`
            );

            console.log(`Environment: ${config.nodeEnv}`);
        });

        const shutdown = async (signal) => {
            console.log(`${signal} received. Shutting down...`);

            server.close(async () => {
                const mongoose = require("mongoose");

                await mongoose.connection.close();

                console.log("Server and database connections closed");
                process.exit(0);
            });
        };

        process.on("SIGINT", () => shutdown("SIGINT"));
        process.on("SIGTERM", () => shutdown("SIGTERM"));

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
