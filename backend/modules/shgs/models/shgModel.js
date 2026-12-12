
const mongoose = require("mongoose");

const shgSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            index: true
        },

        // SHG identity
        name: {
            type: String,
            trim: true
        },

        groupName: {
            type: String,
            required: true,
            trim: true
        },

        registrationNumber: {
            type: String,
            trim: true,
            sparse: true,
            unique: true
        },

        registrationDate: Date,
        formationDate: Date,

        description: {
            type: String,
            trim: true
        },

        totalMembers: {
            type: Number,
            min: 1
        },

        presidentName: {
            type: String,
            trim: true
        },

        secretaryName: {
            type: String,
            trim: true
        },

        // Contact information
        contactPerson: {
            type: String,
            trim: true
        },

        contactPhone: {
            type: String,
            trim: true
        },

        contactEmail: {
            type: String,
            lowercase: true,
            trim: true
        },

        phone: {
            type: String,
            trim: true
        },

        email: {
            type: String,
            lowercase: true,
            trim: true
        },

        // Address
        address: {
            village: String,
            gramPanchayat: String,
            block: String,
            district: String,
            state: String,
            pincode: String
        },

        village: String,
        gramPanchayat: String,
        block: String,
        district: String,
        state: String,
        pincode: String,

        // GeoJSON location
        // Coordinates order: [longitude, latitude]
        location: {
            type: {
                type: String,
                enum: ["Point"],
                default: undefined
            },

            coordinates: {
                type: [Number],
                default: undefined,
                validate: {
                    validator: function (coordinates) {
                        if (coordinates === undefined) return true;

                        if (!Array.isArray(coordinates) ||
                            coordinates.length !== 2) {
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
                    message: "Invalid longitude or latitude."
                }
            }
        },

        // Verification
        verificationStatus: {
            type: String,
            enum: [
                "not_submitted",
                "pending",
                "approved",
                "rejected",
                "resubmission_required"
            ],
            default: "not_submitted"
        },

        latestAdminRemarks: {
            type: String,
            default: null
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        verifiedAt: {
            type: Date,
            default: null
        },

        applicationHistory: [
            {
                status: {
                    type: String,
                    enum: [
                        "pending",
                        "approved",
                        "rejected",
                        "resubmission_required"
                    ],
                    required: true
                },

                remarks: {
                    type: String,
                    default: ""
                },

                changedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User"
                },

                changedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

// Geospatial index for nearby SHG and warehouse searches
shgSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("SHG", shgSchema);
