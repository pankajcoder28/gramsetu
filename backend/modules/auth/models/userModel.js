
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const ROLES = require("../../../shared/constants/roles");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
            required: true,
            minlength: 8,
            select: false,
        },

        phone: {
            type: String,
            trim: true,
            default: null,
        },

        role: {
            type: String,
            enum: Object.values(ROLES).filter(
                (value) => typeof value === "string"
            ),
            required: true,
        },

        isEmailVerified: {
            type: Boolean,
            default: false,
        },

        emailVerificationTokenHash: {
            type: String,
            select: false,
            default: null,
        },

        emailVerificationTokenExpires: {
            type: Date,
            select: false,
            default: null,
        },

        isPhoneVerified: {
            type: Boolean,
            default: false,
        },

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

userSchema.index(
    { phone: 1 },
    {
        unique: true,
        name: "phone_unique_string",
        partialFilterExpression: { phone: { $type: "string" } },
    }
);

// Hash password before saving
userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    this.password = await bcrypt.hash(this.password, 12);
});

// Compare password
userSchema.methods.comparePassword = async function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = User;
