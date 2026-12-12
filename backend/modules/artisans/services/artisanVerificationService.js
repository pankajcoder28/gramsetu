
const Artisan = require("../models/artisanModel");
const AppError = require("../../../shared/utils/AppError");

// Submit a new application or resubmit a corrected application
const submitApplication = async (user, applicationData) => {
    const { artisanType, address } = applicationData;

    if (!user.phone) {
        throw new AppError(
            "Your account does not have a registered phone number.",
            400
        );
    }

    if (!artisanType || !artisanType.trim()) {
        throw new AppError("Artisan type is required.", 400);
    }

    if (
        !address ||
        !address.state ||
        !address.district ||
        !address.village
    ) {
        throw new AppError(
            "State, district and village are required.",
            400
        );
    }

    let artisan = await Artisan.findOne({ user: user._id });

    if (!artisan) {
        artisan = new Artisan({
            user: user._id,
            phone: user.phone,
            artisanType: artisanType.trim(),
            address,
            verificationStatus: "pending",
        });
    } else {
        if (
            artisan.verificationStatus === "pending" ||
            artisan.verificationStatus === "approved"
        ) {
            throw new AppError(
                "You cannot submit an application in the current verification status.",
                400
            );
        }

        if (
            !["not_submitted", "rejected", "resubmission_required"].includes(
                artisan.verificationStatus
            )
        ) {
            throw new AppError("Invalid application status.", 400);
        }

        artisan.artisanType = artisanType.trim();
        artisan.address = address;
        artisan.phone = user.phone;
        artisan.verificationStatus = "pending";
        artisan.latestAdminRemarks = null;
    }

    const submissionNumber = artisan.applicationHistory.length + 1;

    artisan.applicationHistory.push({
        submissionNumber,
        submittedAt: new Date(),
        status: "pending",
    });

    await artisan.save();

    return artisan;
};

// Get artisan's own application
const getMyApplication = async (userId) => {
    const artisan = await Artisan.findOne({ user: userId })
        .populate("reviewedBy", "name email");

    if (!artisan) {
        throw new AppError(
            "No artisan application found.",
            404
        );
    }

    return artisan;
};

// Get all applications for admin
const getAllApplications = async (filters = {}) => {
    const {
        status,
        page = 1,
        limit = 10,
    } = filters;

    const query = {};

    if (status) {
        const allowedStatuses = [
            "not_submitted",
            "pending",
            "approved",
            "rejected",
            "resubmission_required",
        ];

        if (!allowedStatuses.includes(status)) {
            throw new AppError("Invalid verification status.", 400);
        }

        query.verificationStatus = status;
    }

    const skip = (page - 1) * limit;

    const [applications, total] = await Promise.all([
        Artisan.find(query)
            .populate("user", "name email phone")
            .populate("reviewedBy", "name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),

        Artisan.countDocuments(query),
    ]);

    return {
        applications,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
    };
};

// Get one artisan application for admin
const getApplicationById = async (artisanId) => {
    const artisan = await Artisan.findById(artisanId)
        .populate("user", "name email phone")
        .populate("reviewedBy", "name email")
        .populate("reviewHistory.reviewedBy", "name email");

    if (!artisan) {
        throw new AppError("Artisan application not found.", 404);
    }

    return artisan;
};

// Common admin review operation
const reviewApplication = async (
    artisanId,
    adminId,
    action,
    remarks
) => {
    const allowedActions = [
        "approved",
        "rejected",
        "resubmission_required",
    ];

    if (!allowedActions.includes(action)) {
        throw new AppError("Invalid review action.", 400);
    }

    if (!remarks || !remarks.trim()) {
        throw new AppError(
            "Admin remarks are required.",
            400
        );
    }

    const artisan = await Artisan.findById(artisanId);

    if (!artisan) {
        throw new AppError("Artisan application not found.", 404);
    }

    if (artisan.verificationStatus !== "pending") {
        throw new AppError(
            "Only pending applications can be reviewed.",
            400
        );
    }

    artisan.verificationStatus = action;
    artisan.latestAdminRemarks = remarks.trim();
    artisan.reviewedBy = adminId;
    artisan.reviewedAt = new Date();

    if (action === "approved") {
        artisan.verifiedAt = new Date();
    } else {
        artisan.verifiedAt = null;
    }

    // Update the latest submission's status
    const latestApplication =
        artisan.applicationHistory[
            artisan.applicationHistory.length - 1
        ];

    if (latestApplication) {
        latestApplication.status = action;
    }

    // Preserve the admin review history
    artisan.reviewHistory.push({
        action,
        remarks: remarks.trim(),
        reviewedBy: adminId,
        reviewedAt: new Date(),
    });

    await artisan.save();

    return artisan;
};

const approveApplication = async (
    artisanId,
    adminId,
    remarks
) => {
    return reviewApplication(
        artisanId,
        adminId,
        "approved",
        remarks
    );
};

const rejectApplication = async (
    artisanId,
    adminId,
    remarks
) => {
    return reviewApplication(
        artisanId,
        adminId,
        "rejected",
        remarks
    );
};

const requestResubmission = async (
    artisanId,
    adminId,
    remarks
) => {
    return reviewApplication(
        artisanId,
        adminId,
        "resubmission_required",
        remarks
    );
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
