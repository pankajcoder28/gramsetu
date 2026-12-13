
const mongoose = require("mongoose");

const mfpBuyerRequestSchema = new mongoose.Schema(
    {
        requestNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        buyer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        mfpProduct: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPProduct",
            required: true,
            index: true,
        },

        mfpType: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },

        requestedQuantity: {
            type: Number,
            required: true,
            min: 0.001,
        },

        quantityUnit: {
            type: String,
            enum: ["kg", "quintal", "tonne"],
            default: "tonne",
            required: true,
        },

        grade: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPGrade",
            required: true,
            index: true,
        },

        deliveryLocation: {
            addressLine1: {
                type: String,
                required: true,
                trim: true,
            },

            addressLine2: {
                type: String,
                trim: true,
            },

            village: {
                type: String,
                trim: true,
            },

            district: {
                type: String,
                required: true,
                trim: true,
            },

            state: {
                type: String,
                required: true,
                trim: true,
            },

            pincode: {
                type: String,
                required: true,
                trim: true,
            },

            coordinates: {
                type: {
                    type: String,
                    enum: ["Point"],
                    default: "Point",
                },

                coordinates: {
                    type: [Number],
                    default: undefined,
                },
            },
        },

        status: {
            type: String,
            enum: [
                "submitted",
                "matching",
                "allocation_pending",
                "partially_allocated",
                "awaiting_shg_acceptance",
                "partially_accepted",
                "fully_accepted",
                "replacement_pending",
                "fulfilled",
                "cancelled",
                "failed",
            ],
            default: "submitted",
            index: true,
        },

        totalAllocatedQuantity: {
            type: Number,
            default: 0,
            min: 0,
        },

        totalAcceptedQuantity: {
            type: Number,
            default: 0,
            min: 0,
        },

        totalRejectedQuantity: {
            type: Number,
            default: 0,
            min: 0,
        },

        remainingQuantity: {
            type: Number,
            default: 0,
            min: 0,
        },

        matchingCompletedAt: {
            type: Date,
            default: null,
        },

        allocationCompletedAt: {
            type: Date,
            default: null,
        },

        fulfilledAt: {
            type: Date,
            default: null,
        },

        cancelledAt: {
            type: Date,
            default: null,
        },

        cancellationReason: {
            type: String,
            trim: true,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

mfpBuyerRequestSchema.index({
    status: 1,
    mfpProduct: 1,
    grade: 1,
    createdAt: -1,
});

mfpBuyerRequestSchema.index({
    "deliveryLocation.coordinates": "2dsphere",
});

module.exports = mongoose.model(
    "MFPBuyerRequest",
    mfpBuyerRequestSchema
);
