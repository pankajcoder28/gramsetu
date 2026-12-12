
const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema(
    {
        state: {
            type: String,
            required: true,
            trim: true,
        },
        district: {
            type: String,
            required: true,
            trim: true,
        },
        village: {
            type: String,
            required: true,
            trim: true,
        },
        pincode: {
            type: String,
            trim: true,
            default: null,
        },
    },
    { _id: false }
);

const documentSchema = new mongoose.Schema(
    {
        documentType: {
            type: String,
            enum: [
                "masked_aadhaar",
                "voter_id",
                "other",
            ],
            required: true,
        },
        storageKey: {
            type: String,
            default: null,
            select: false,
        },
        uploadStatus: {
            type: String,
            enum: ["not_uploaded", "uploaded", "verified", "rejected"],
            default: "not_uploaded",
        },
        remarks: {
            type: String,
            trim: true,
            default: null,
        },
    },
    { _id: false }
);

const certificateSchema = new mongoose.Schema(
    {
        certificateType: {
            type: String,
            trim: true,
            required: true,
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
            default: null,
            select: false,
        },
        uploadStatus: {
            type: String,
            enum: ["not_uploaded", "uploaded", "verified", "rejected"],
            default: "not_uploaded",
        },
    },
    { _id: false }
);

const reviewHistorySchema = new mongoose.Schema(
    {
        action: {
            type: String,
            enum: [
                "approved",
                "rejected",
                "resubmission_required",
            ],
            required: true,
        },
        remarks: {
            type: String,
            trim: true,
            required: true,
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        reviewedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false }
);

const applicationHistorySchema = new mongoose.Schema(
    {
        submissionNumber: {
            type: Number,
            required: true,
        },
        submittedAt: {
            type: Date,
            default: Date.now,
        },
        status: {
            type: String,
            enum: [
                "pending",
                "approved",
                "rejected",
                "resubmission_required",
            ],
            default: "pending",
        },
    },
    { _id: false }
);

const artisanSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },

        phone: {
            type: String,
            required: true,
            trim: true,
        },

        artisanType: {
            type: String,
            required: true,
            trim: true,
        },

        address: {
            type: addressSchema,
            required: true,
        },

        identityDocument: {
            type: documentSchema,
            default: null,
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

        applicationHistory: {
            type: [applicationHistorySchema],
            default: [],
        },

        reviewHistory: {
            type: [reviewHistorySchema],
            default: [],
        },

        latestAdminRemarks: {
            type: String,
            trim: true,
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
    },
    {
        timestamps: true,
    }
);

artisanSchema.index({ verificationStatus: 1 });
artisanSchema.index({ createdAt: -1 });

const Artisan = mongoose.model("Artisan", artisanSchema);

module.exports = Artisan;
