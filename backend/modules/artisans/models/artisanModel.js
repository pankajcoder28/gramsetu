const mongoose = require("mongoose");

const documentReviewSchema = new mongoose.Schema(
    {
        uploadStatus: {
            type: String,
            enum: ["uploaded", "verified", "rejected"],
            default: "uploaded",
        },
        remarks: {
            type: String,
            default: null,
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        reviewedAt: {
            type: Date,
            default: null,
        },
    },
    {
        _id: false,
    }
);

const identityDocumentSchema = new mongoose.Schema(
    {
        documentType: {
            type: String,
            required: true,
            trim: true,
        },
        storageKey: {
            type: String,
            required: true,
            select: false,
        },
        storagePath: {
            type: String,
            required: true,
            select: false,
        },
        originalName: {
            type: String,
            required: true,
        },
        mimeType: {
            type: String,
            required: true,
        },
        fileSize: {
            type: Number,
            required: true,
        },
        uploadStatus: documentReviewSchema.path("uploadStatus"),
        remarks: documentReviewSchema.path("remarks"),
        reviewedBy: documentReviewSchema.path("reviewedBy"),
        reviewedAt: documentReviewSchema.path("reviewedAt"),
    },
    {
        _id: false,
    }
);

const certificateSchema = new mongoose.Schema(
    {
        certificateType: {
            type: String,
            required: true,
            trim: true,
            default: "other",
        },
        issuingAuthority: {
            type: String,
            trim: true,
            default: null,
        },
        certificateNumber: {
            type: String,
            trim: true,
            default: null,
        },
        storageKey: {
            type: String,
            required: true,
            select: false,
        },
        storagePath: {
            type: String,
            required: true,
            select: false,
        },
        originalName: {
            type: String,
            required: true,
        },
        mimeType: {
            type: String,
            required: true,
        },
        fileSize: {
            type: Number,
            required: true,
        },
        uploadStatus: documentReviewSchema.path("uploadStatus"),
        remarks: documentReviewSchema.path("remarks"),
        reviewedBy: documentReviewSchema.path("reviewedBy"),
        reviewedAt: documentReviewSchema.path("reviewedAt"),
    },
    {
        _id: false,
    }
);

const applicationHistorySchema = new mongoose.Schema(
    {
        status: {
            type: String,
            enum: [
                "pending",
                "approved",
                "rejected",
                "resubmission_required",
            ],
            required: true,
        },
        remarks: {
            type: String,
            default: null,
        },
        changedAt: {
            type: Date,
            required: true,
            default: Date.now,
        },
        changedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    {
        _id: false,
    }
);

const artisanSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            index: true,
        },
        craftCategory: {
            type: String,
            required: true,
            trim: true,
        },
        village: {
            type: String,
            required: true,
            trim: true,
        },
        district: {
            type: String,
            required: true,
            trim: true,
        },
        identityDocument: {
            type: identityDocumentSchema,
            required: true,
        },
        certificates: {
            type: [certificateSchema],
            default: [],
        },
        verificationStatus: {
            type: String,
            enum: [
                "not_submitted",
                "pending",
                "approved",
                "rejected",
                "resubmission_required",
            ],
            default: "not_submitted",
        },
        latestAdminRemarks: {
            type: String,
            default: null,
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        reviewedAt: {
            type: Date,
            default: null,
        },
        verifiedAt: {
            type: Date,
            default: null,
        },
        applicationHistory: {
            type: [applicationHistorySchema],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Artisan", artisanSchema);
