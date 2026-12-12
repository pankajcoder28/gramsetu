
const Artisan = require("../models/artisanModel");
const AppError = require("../../../shared/utils/AppError");

// Submit a new application or resubmit a corrected application
const submitApplication = async (user, applicationData) => {
    const {
        craftCategory,
        village,
        district,
    } = applicationData;

    // Validate personal details from authenticated User account
    if (!user.name || !user.name.trim()) {
        throw new AppError(
            "Your account does not have a registered name.",
            400
        );
    }

    if (!user.phone || !user.phone.trim()) {
        throw new AppError(
            "Your account does not have a registered mobile number.",
            400
        );
    }

    if (!user.email || !user.email.trim()) {
        throw new AppError(
            "Your account does not have a registered email address.",
            400
        );
    }

    // Validate artisan application details
    if (
        typeof craftCategory !== "string" ||
        !craftCategory.trim()
    ) {
        throw new AppError(
            "Craft category is required.",
            400
        );
    }

    if (
        typeof village !== "string" ||
        !village.trim()
    ) {
        throw new AppError(
            "Village/location is required.",
            400
        );
    }

    if (
        typeof district !== "string" ||
        !district.trim()
    ) {
        throw new AppError(
            "District is required.",
            400
        );
    }

    let artisan = await Artisan.findOne({
        user: user._id,
    });

    if (!artisan) {
        artisan = new Artisan({
            user: user._id,
            craftCategory: craftCategory.trim(),
            village: village.trim(),
            district: district.trim(),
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
            ![
                "not_submitted",
                "rejected",
                "resubmission_required",
            ].includes(artisan.verificationStatus)
        ) {
            throw new AppError(
                "Invalid application status.",
                400
            );
        }

        artisan.craftCategory = craftCategory.trim();
        artisan.village = village.trim();
        artisan.district = district.trim();

        artisan.verificationStatus = "pending";
        artisan.latestAdminRemarks = null;
        artisan.reviewedBy = null;
        artisan.reviewedAt = null;
        artisan.verifiedAt = null;
    }

    const submissionNumber =
        artisan.applicationHistory.length + 1;

    artisan.applicationHistory.push({
        submissionNumber,
        submittedAt: new Date(),
        status: "pending",
    });

    await artisan.save();

    // Return artisan profile with personal details
    return Artisan.findById(artisan._id)
        .populate("user", "name email phone");
};


// Get artisan's own application
const getMyApplication = async (userId) => {
    const artisan = await Artisan.findOne({
        user: userId,
    })
        .populate("user", "name email phone")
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
            throw new AppError(
                "Invalid verification status.",
                400
            );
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
        throw new AppError(
            "Artisan application not found.",
            404
        );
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
        throw new AppError(
            "Invalid review action.",
            400
        );
    }

    if (
        typeof remarks !== "string" ||
        !remarks.trim()
    ) {
        throw new AppError(
            "Admin remarks are required.",
            400
        );
    }

    const artisan = await Artisan.findById(artisanId);

    if (!artisan) {
        throw new AppError(
            "Artisan application not found.",
            404
        );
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

    // Update latest application history
    const latestApplication =
        artisan.applicationHistory[
            artisan.applicationHistory.length - 1
        ];

    if (latestApplication) {
        latestApplication.status = action;
    }

    // Preserve admin review history
    artisan.reviewHistory.push({
        action,
        remarks: remarks.trim(),
        reviewedBy: adminId,
        reviewedAt: new Date(),
    });

    await artisan.save();

    return Artisan.findById(artisan._id)
        .populate("user", "name email phone")
        .populate("reviewedBy", "name email");
};


// Approve application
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


// Reject application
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


// Request resubmission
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
