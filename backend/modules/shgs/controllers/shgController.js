
const shgService = require("../services/shgService");

const catchAsync = require("../../../shared/utils/catchAsync");

const {
    sendSuccess
} = require("../../../shared/utils/responseHandler");

// Create SHG profile
exports.createProfile = catchAsync(async (req, res) => {
    const shg = await shgService.createProfile(
        req.user._id,
        req.body
    );

    return sendSuccess(
        res,
        "SHG profile created successfully.",
        shg,
        201
    );
});

// Get SHG profile
exports.getMyProfile = catchAsync(async (req, res) => {
    const shg = await shgService.getMyProfile(
        req.user._id
    );

    return sendSuccess(
        res,
        "SHG profile retrieved successfully.",
        shg
    );
});

// Update SHG profile and location
exports.updateProfile = catchAsync(async (req, res) => {
    const shg = await shgService.updateProfile(
        req.user._id,
        req.body
    );

    return sendSuccess(
        res,
        "SHG profile updated successfully.",
        shg
    );
});

// Submit SHG application
exports.submitApplication = catchAsync(async (req, res) => {
    const shg = await shgService.submitApplication(
        req.user._id
    );

    return sendSuccess(
        res,
        "SHG application submitted successfully for admin verification.",
        shg
    );
});

// Get application status
exports.getMyApplication = catchAsync(async (req, res) => {
    const shg = await shgService.getMyProfile(
        req.user._id
    );

    return sendSuccess(
        res,
        "SHG application status retrieved successfully.",
        {
            groupName: shg.groupName,
            verificationStatus: shg.verificationStatus,
            latestAdminRemarks: shg.latestAdminRemarks,
            applicationHistory: shg.applicationHistory,

            submittedAt: shg.applicationHistory.length
                ? shg.applicationHistory[
                    shg.applicationHistory.length - 1
                ].changedAt
                : null,

            reviewedAt: shg.reviewedAt,
            verifiedAt: shg.verifiedAt
        }
    );
});
