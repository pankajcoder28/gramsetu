
const mongoose = require("mongoose");

const mfpOrderAllocationSchema = new mongoose.Schema(
    {
        allocationNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        buyerRequest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPBuyerRequest",
            required: true,
            index: true,
        },

        shg: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SHG",
            required: true,
            index: true,
        },

        mfpProduct: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPProduct",
            required: true,
        },

        grade: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPGrade",
            required: true,
        },

        allocatedQuantity: {
            type: Number,
            required: true,
            min: 0.001,
        },

        acceptedQuantity: {
            type: Number,
            default: 0,
            min: 0,
        },

        rejectedQuantity: {
            type: Number,
            default: 0,
            min: 0,
        },

        quantityUnit: {
            type: String,
            enum: ["kg", "quintal", "tonne"],
            default: "tonne",
        },

        allocationType: {
            type: String,
            enum: ["primary", "replacement"],
            default: "primary",
            index: true,
        },

        replacesAllocation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPOrderAllocation",
            default: null,
        },

        status: {
            type: String,
            enum: [
                "offered",
                "accepted",
                "partially_accepted",
                "rejected",
                "expired",
                "replacement_pending",
                "cancelled",
                "fulfilled",
            ],
            default: "offered",
            index: true,
        },

        acceptanceDeadline: {
            type: Date,
            required: true,
            index: true,
        },

        respondedAt: {
            type: Date,
            default: null,
        },

        rejectionReason: {
            type: String,
            trim: true,
            default: null,
        },

        distanceKm: {
            type: Number,
            min: 0,
            default: null,
        },

        estimatedTravelTimeMinutes: {
            type: Number,
            min: 0,
            default: null,
        },

        shgLocationSnapshot: {
            latitude: Number,
            longitude: Number,
        },

        deliveryLocationSnapshot: {
            latitude: Number,
            longitude: Number,
        },

        stockReservationExpiresAt: {
            type: Date,
            default: null,
        },

        stockReserved: {
            type: Boolean,
            default: false,
        },

        notes: {
            type: String,
            trim: true,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

mfpOrderAllocationSchema.index({
    buyerRequest: 1,
    status: 1,
});

mfpOrderAllocationSchema.index({
    shg: 1,
    status: 1,
    acceptanceDeadline: 1,
});

mfpOrderAllocationSchema.index({
    buyerRequest: 1,
    shg: 1,
    allocationType: 1,
});

module.exports = mongoose.model(
    "MFPOrderAllocation",
    mfpOrderAllocationSchema
);
