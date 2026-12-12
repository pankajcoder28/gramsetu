
const User = require("../../auth/models/userModel");

const catchAsync = require("../../../shared/utils/catchAsync");
const ROLES = require("../../../shared/constants/roles");

const getAllUsers = catchAsync(async (req, res) => {
    const {
        page = 1,
        limit = 20,
        role,
        search,
    } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, Number(limit) || 20));

    const filter = {};

    if (role) {
        filter.role = role;
    }

    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { phone: { $regex: search, $options: "i" } },
        ];
    }

    const [users, total] = await Promise.all([
        User.find(filter)
            .select("-password -otp -resetPasswordToken")
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber)
            .lean(),

        User.countDocuments(filter),
    ]);

    res.status(200).json({
        success: true,
        data: {
            users,
            pagination: {
                total,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(total / limitNumber),
            },
        },
    });
});

const getUserById = catchAsync(async (req, res) => {
    const user = await User.findById(req.params.userId)
        .select("-password -otp -resetPasswordToken")
        .lean();

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found",
        });
    }

    res.status(200).json({
        success: true,
        data: user,
    });
});

const updateUserStatus = catchAsync(async (req, res) => {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
        return res.status(400).json({
            success: false,
            message: "isActive must be a boolean",
        });
    }

    const user = await User.findById(req.params.userId);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found",
        });
    }

    if (user.role === ROLES.ADMIN) {
        return res.status(403).json({
            success: false,
            message: "Admin accounts cannot be modified through this endpoint",
        });
    }

    user.isActive = isActive;

    await user.save();

    res.status(200).json({
        success: true,
        message: `User ${isActive ? "activated" : "deactivated"} successfully`,
    });
});

module.exports = {
    getAllUsers,
    getUserById,
    updateUserStatus,
};
