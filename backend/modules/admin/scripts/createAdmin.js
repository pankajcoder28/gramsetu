
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../../auth/models/userModel");
const ROLES = require("../../../shared/constants/roles");

const createAdmin = async () => {
    try {
        const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

        if (!MONGODB_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
            throw new Error("Missing required admin environment variables");
        }

        if (ADMIN_PASSWORD.length < 12) {
            throw new Error("Admin password must be at least 12 characters");
        }

        await mongoose.connect(MONGODB_URI);

        const email = ADMIN_EMAIL.trim().toLowerCase();

        const existingAdmin = await User.findOne({ email });

        if (existingAdmin) {
            if (existingAdmin.role === ROLES.ADMIN) {
                console.log("Admin account already exists.");
                return;
            }

            throw new Error(
                "This email already belongs to another account. Do not overwrite its role."
            );
        }

        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

        const admin = await User.create({
            name: ADMIN_NAME,
            email,
            password: hashedPassword,
            role: ROLES.ADMIN,
            emailVerified: false,
        });

        console.log("Admin account created successfully.");
        console.log("Admin ID:", admin._id);
        console.log("Email verification is required before login.");
    } catch (error) {
        console.error("Admin creation failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();
