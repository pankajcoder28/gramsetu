
const mongoose = require("mongoose");

const connectDB = async () => {
    const uri = process.env.MONGO_URI;

    if (!uri) {
        throw new Error("MONGO_URI is missing");
    }

    try {
        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("MongoDB Connected Successfully");

        mongoose.connection.on("disconnected", () => {
            console.error("MongoDB Disconnected");
        });

        mongoose.connection.on("reconnected", () => {
            console.log("MongoDB Reconnected");
        });

        mongoose.connection.on("error", (error) => {
            console.error("MongoDB Error:", error.message);
        });

    } catch (error) {
        console.error("MongoDB Connection Failed:", error.message);
        throw error;
    }
};

module.exports = connectDB;
