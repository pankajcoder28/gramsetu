const mongoose = require("mongoose");
const SHG = require("../models/shgModel");
const AppError = require("../../../shared/utils/AppError");

const APPLICATION_STATUSES = [
    "not_submitted",
    "pending",
    "approved",
    "rejected",
    "resubmission_required",
];
const REVIEW_STATUSES = [
    "approved",
    "rejected",
    "resubmission_required",
];

const getAllApplications = async ({ status, page = 1, limit = 10 } = {}) => {
    if (status && status !== "all" && !APPLICATION_STATUSES.includes(status)) {
        throw new AppError("Invalid SHG application status.", 400);
    }

    const query = status && status !== "all"
        ? { verificationStatus: status }
        : {};
    const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(100, Math.max(parseInt(limit, 10) || 10, 1));
    const statusesToCount = APPLICATION_STATUSES;

    const [applications, filteredTotal, total, ...statusTotals] = await Promise.all([
        SHG.find(query)
            .populate("user", "name email phone")
            .populate("reviewedBy", "name email")
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * pageSize)
            .limit(pageSize),
        SHG.countDocuments(query),
        SHG.countDocuments(),
        ...statusesToCount.map((applicationStatus) =>
            SHG.countDocuments({ verificationStatus: applicationStatus }),
        ),
    ]);

    return {
        applications,
        pagination: {
            page: pageNumber,
            limit: pageSize,
            total: filteredTotal,
            totalPages: Math.ceil(filteredTotal / pageSize),
        },
        counts: {
            total,
            ...Object.fromEntries(
                statusesToCount.map((applicationStatus, index) => [
                    applicationStatus,
                    statusTotals[index],
                ]),
            ),
        },
    };
};

const reviewApplication = async (shgId, status, remarks, adminId) => {
    if (!mongoose.isValidObjectId(shgId)) {
        throw new AppError("Invalid SHG application ID.", 400);
    }

    if (!REVIEW_STATUSES.includes(status)) {
        throw new AppError("Invalid SHG application review status.", 400);
    }

    const cleanRemarks = remarks?.trim() || "";
    if (status !== "approved" && !cleanRemarks) {
        throw new AppError(
            "A remark is required when rejecting an application or requesting resubmission.",
            400,
        );
    }

    const shg = await SHG.findById(shgId);
    if (!shg) {
        throw new AppError("SHG application not found.", 404);
    }

    if (shg.verificationStatus !== "pending") {
        throw new AppError("Only pending SHG applications can be reviewed.", 400);
    }

    shg.verificationStatus = status;
    shg.latestAdminRemarks = cleanRemarks || null;
    shg.reviewedBy = adminId;
    shg.reviewedAt = new Date();
    shg.verifiedAt = status === "approved" ? new Date() : null;
    shg.applicationHistory.push({
        status,
        remarks: cleanRemarks,
        changedBy: adminId,
        changedAt: new Date(),
    });

    await shg.save();
    await shg.populate([
        { path: "user", select: "name email phone" },
        { path: "reviewedBy", select: "name email" },
    ]);

    return shg;
};

module.exports = {
    getAllApplications,
    reviewApplication,
};