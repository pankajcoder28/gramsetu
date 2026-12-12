
const User = require("../models/userModel");
const generateToken = require("../../../shared/utils/generateToken");
const AppError = require("../../../shared/utils/AppError");
const ROLES = require("../../../shared/constants/roles");

// Public registration roles
const PUBLIC_REGISTRATION_ROLES = ROLES.PUBLIC_ROLES;


// REGISTER
exports.register = async (req, res, next) => {
    try {
        const { name, email, phone, password, role } = req.body;

        // Required fields
        if (!name || !email || !password) {
            return next(
                new AppError(
                    "Name, email and password are required.",
                    400
                )
            );
        }

        // Validate input types
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return next(new AppError("Invalid input data.", 400));
        }

        if (
            phone !== undefined &&
            phone !== null &&
            typeof phone !== "string"
        ) {
            return next(new AppError("Invalid phone number.", 400));
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone =
            typeof phone === "string" ? phone.trim() : "";

        if (!normalizedName || !normalizedEmail) {
            return next(
                new AppError("Name and email cannot be empty.", 400)
            );
        }

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return next(new AppError("Invalid email address.", 400));
        }

        // Validate password
        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return next(
                new AppError(
                    "Password must contain at least 8 characters and cannot exceed 72 bytes.",
                    400
                )
            );
        }

        // Validate registration role
        const selectedRole = role || ROLES.USER;

        if (!PUBLIC_REGISTRATION_ROLES.includes(selectedRole)) {
            return next(
                new AppError(
                    "You are not permitted to register with this role.",
                    403
                )
            );
        }

        // Artisan must provide a mobile number
        if (
            selectedRole === ROLES.ARTISAN &&
            !normalizedPhone
        ) {
            return next(
                new AppError(
                    "Mobile number is required for artisan registration.",
                    400
                )
            );
        }

        // Validate phone format when provided
        if (normalizedPhone && !/^\+?[0-9]{10,15}$/.test(normalizedPhone)) {
            return next(
                new AppError("Please provide a valid mobile number.", 400)
            );
        }

        // Check existing email
        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return next(
                new AppError(
                    "An account with this email already exists.",
                    409
                )
            );
        }

        // Create user
        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            phone: normalizedPhone || null,
            password,
            role: selectedRole,
            isEmailVerified: false,
        });

        // Generate JWT
        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            message: "Registration successful.",
            token,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    isActive: user.isActive,
                    isEmailVerified: user.isEmailVerified,
                    isPhoneVerified: user.isPhoneVerified,
                },
            },
        });

    } catch (error) {
        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern || {})[0];

            return next(
                new AppError(
                    field === "phone"
                        ? "This phone number is already registered."
                        : "Email is already registered.",
                    409
                )
            );
        }

        next(error);
    }
};


// LOGIN
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return next(
                new AppError(
                    "Email and password are required.",
                    400
                )
            );
        }

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return next(new AppError("Invalid input data.", 400));
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail,
        }).select("+password");

        if (!user || !(await user.comparePassword(password))) {
            return next(
                new AppError("Invalid email or password.", 401)
            );
        }

        if (!user.isActive) {
            return next(
                new AppError("Your account has been deactivated.", 403)
            );
        }

        // Generate JWT
        const token = generateToken(user._id);

        res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    isActive: user.isActive,
                    isEmailVerified: user.isEmailVerified,
                    isPhoneVerified: user.isPhoneVerified,
                },
            },
        });

    } catch (error) {
        next(error);
    }
};


// GET LOGGED-IN USER
exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return next(
                new AppError("User account not found.", 404)
            );
        }

        res.status(200).json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    isActive: user.isActive,
                    isEmailVerified: user.isEmailVerified,
                    isPhoneVerified: user.isPhoneVerified,
                    createdAt: user.createdAt,
                },
            },
        });

    } catch (error) {
        next(error);
    }
};
