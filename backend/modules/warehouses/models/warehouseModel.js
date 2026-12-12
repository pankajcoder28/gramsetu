
const mongoose = require("mongoose");

const warehouseDocumentSchema = new mongoose.Schema(
    {
        documentType: {
            type: String,
            enum: [
                "aadhaar_verification",
                "property_document",
                "lease_agreement",
                "warehouse_photo",
                "other",
            ],
            required: true,
        },

        storageKey: {
            type: String,
            select: false,
        },

        storagePath: {
            type: String,
            select: false,
        },

        originalName: {
            type: String,
            trim: true,
        },

        mimeType: String,

        fileSize: Number,

        reviewStatus: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },

        adminRemarks: {
            type: String,
            trim: true,
            default: "",
        },
    },
    { timestamps: true }
);

const warehouseModelSchema = new mongoose.Schema(
    {
        // Link to existing User account
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },

        // Owner details
        ownerName: {
            type: String,
            required: true,
            trim: true,
        },

        aadhaarVerification: {
            status: {
                type: String,
                enum: ["not_verified", "pending", "verified", "failed"],
                default: "not_verified",
            },

            maskedAadhaar: {
                type: String,
                default: null,
            },

            verificationReference: {
                type: String,
                default: null,
                select: false,
            },
        },

        // Warehouse details
        warehouseName: {
            type: String,
            required: true,
            trim: true,
        },

        warehouseType: {
            type: String,
            enum: [
                "general",
                "dry_storage",
                "cold_storage",
                "other",
            ],
            required: true,
        },

        propertyOwnership: {
            type: String,
            enum: ["owned", "leased"],
            required: true,
        },

        // Property address
        address: {
            type: String,
            required: true,
            trim: true,
        },

        village: {
            type: String,
            trim: true,
            required: true,
        },

        gramPanchayat: {
            type: String,
            trim: true,
        },

        block: {
            type: String,
            trim: true,
            required: true,
        },

        district: {
            type: String,
            trim: true,
            required: true,
        },

        state: {
            type: String,
            trim: true,
            default: "Odisha",
        },

        pincode: {
            type: String,
            required: true,
            match: /^[0-9]{6}$/,
        },

        // GeoJSON location: [longitude, latitude]
        location: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point",
            },

            coordinates: {
                type: [Number],
                required: true,
                validate: {
                    validator: function (coordinates) {
                        if (!Array.isArray(coordinates) || coordinates.length !== 2) {
                            return false;
                        }

                        const [longitude, latitude] = coordinates;

                        return (
                            Number.isFinite(longitude) &&
                            Number.isFinite(latitude) &&
                            longitude >= -180 &&
                            longitude <= 180 &&
                            latitude >= -90 &&
                            latitude <= 90
                        );
                    },
                    message: "Location must contain valid [longitude, latitude] coordinates.",
                },
            },
        },

        formattedAddress: {
            type: String,
            trim: true,
        },

        locationSource: {
            type: String,
            enum: ["gps", "map_pin", "manual"],
            default: "manual",
        },

        // Capacity
        totalCapacity: {
            type: Number,
            required: true,
            min: 0,
        },

        availableCapacity: {
            type: Number,
            required: true,
            min: 0,
        },

        capacityUnit: {
            type: String,
            enum: ["kg", "quintal", "tonne"],
            default: "kg",
        },

        // Documents
        documents: {
            type: [warehouseDocumentSchema],
            default: [],
        },

        // Admin verification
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
            trim: true,
            default: "",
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

        applicationHistory: [
            {
                status: {
                    type: String,
                    enum: [
                        "pending",
                        "approved",
                        "rejected",
                        "resubmission_required",
                    ],
                },

                remarks: {
                    type: String,
                    trim: true,
                    default: "",
                },

                reviewedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    default: null,
                },

                date: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],
    },
    { timestamps: true }
);

// Geospatial index for nearby warehouse searches
warehouseModelSchema.index({ location: "2dsphere" });

warehouseModelSchema.index({
    district: 1,
    block: 1,
});

warehouseModelSchema.index({
    verificationStatus: 1,
});

const Warehouse = mongoose.model("Warehouse", warehouseModelSchema);

module.exports = Warehouse;
