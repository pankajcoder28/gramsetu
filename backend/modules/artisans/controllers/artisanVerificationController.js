
const artisanVerificationService = require("../services/artisanVerificationService");

// Submit artisan application
const submitApplication = async (req, res, next) => {
    try {
        const artisan =
            await artisanVerificationService.submitApplication(
                req.user,
                req.body
            );

        res.status(201).json({
            success: true,
            message: "Artisan application submitted successfully.",
            data: artisan,
        });
    } catch (error) {
        next(error);
    }
};

// Get logged-in artisan's application
const getMyApplication = async (req, res, next) => {
    try {
        const artisan =
            await artisanVerificationService.getMyApplication(
                req.user._id
            );

        res.status(200).json({
            success: true,
            data: artisan,
        });
    } catch (error) {
        next(error);
    }
};

// Admin: Get all applications
const getAllApplications = async (req, res, next) => {
    try {
        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const result =
            await artisanVerificationService.getAllApplications({
                status: req.query.status,
                page,
                limit,
            });

        res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

// Admin: Get one application
const getApplicationById = async (req, res, next) => {
    try {
        const artisan =
            await artisanVerificationService.getApplicationById(
                req.params.artisanId
            );

        res.status(200).json({
            success: true,
            data: artisan,
        });
    } catch (error) {
        next(error);
    }
};

// Admin: Approve application
const approveApplication = async (req, res, next) => {
    try {
        const artisan =
            await artisanVerificationService.approveApplication(
                req.params.artisanId,
                req.user._id,
                req.body.remarks
            );

        res.status(200).json({
            success: true,
            message: "Artisan application approved successfully.",
            data: artisan,
        });
    } catch (error) {
        next(error);
    }
};

// Admin: Reject application
const rejectApplication = async (req, res, next) => {
    try {
        const artisan =
            await artisanVerificationService.rejectApplication(
                req.params.artisanId,
                req.user._id,
                req.body.remarks
            );

        res.status(200).json({
            success: true,
            message: "Artisan application rejected.",
            data: artisan,
        });
    } catch (error) {
        next(error);
    }
};

// Admin: Request resubmission
const requestResubmission = async (req, res, next) => {
    try {
        const artisan =
            await artisanVerificationService.requestResubmission(
                req.params.artisanId,
                req.user._id,
                req.body.remarks
            );

        res.status(200).json({
            success: true,
            message: "Artisan has been requested to resubmit the application.",
            data: artisan,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    submitApplication,
    getMyApplication,
    getAllApplications,
    getApplicationById,
    approveApplication,
    rejectApplication,
    requestResubmission,
};
