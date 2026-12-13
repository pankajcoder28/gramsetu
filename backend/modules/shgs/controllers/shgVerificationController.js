const catchAsync = require("../../../shared/utils/catchAsync");
const shgVerificationService = require("../services/shgVerificationService");

const getAllApplications = catchAsync(async (req, res) => {
    const result = await shgVerificationService.getAllApplications({
        status: req.query.status,
        page: req.query.page,
        limit: req.query.limit,
    });

    res.status(200).json({
        success: true,
        ...result,
    });
});

const reviewApplication = catchAsync(async (req, res) => {
    const shg = await shgVerificationService.reviewApplication(
        req.params.shgId,
        req.body.status,
        req.body.remarks,
        req.user._id,
    );

    res.status(200).json({
        success: true,
        message: `SHG application ${shg.verificationStatus} successfully.`,
        data: shg,
    });
});

module.exports = {
    getAllApplications,
    reviewApplication,
};