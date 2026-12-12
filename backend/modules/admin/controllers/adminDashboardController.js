
const catchAsync = require("../../../shared/utils/catchAsync");

const adminDashboardService = require("../services/adminDashboardService");

const getDashboard = catchAsync(async (req, res) => {
    const stats = await adminDashboardService.getDashboardStats();

    res.status(200).json({
        success: true,
        message: "Admin dashboard fetched successfully",
        data: stats,
    });
});

module.exports = {
    getDashboard,
};
