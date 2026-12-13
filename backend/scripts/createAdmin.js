const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const connectDB = require("../config/database");
const User = require("../modules/auth/models/userModel");
const ROLES = require("../shared/constants/roles");

const createAdmin = async () => {
    const name = (process.env.ADMIN_NAME || "GramSetu Administrator").trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("ADMIN_EMAIL must be a valid email address.");
    }

    if (
        !name ||
        name.length > 100 ||
        password.length < 8 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        throw new Error(
            "ADMIN_NAME must be 1-100 characters and ADMIN_PASSWORD must be 8-72 bytes."
        );
    }

    await connectDB();

    try {
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            if (existingUser.role !== ROLES.ADMIN) {
                throw new Error(
                    "That email belongs to a non-admin account; no role changes were made."
                );
            }

            if (!existingUser.isEmailVerified) {
                existingUser.isEmailVerified = true;
                await existingUser.save();
                console.log("Existing admin account email verification enabled.");
                return;
            }

            console.log("An admin account with that email already exists; no changes made.");
            return;
        }

        await User.create({
            name,
            email,
            password,
            role: ROLES.ADMIN,
            isEmailVerified: true,
        });

        console.log("Admin account created successfully.");
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin().catch((error) => {
    console.error("Admin account setup failed:", error.message);
    process.exitCode = 1;
});
