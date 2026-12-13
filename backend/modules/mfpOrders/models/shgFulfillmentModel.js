
const mongoose = require("mongoose");

const shgFulfillmentSchema = new mongoose.Schema(
    {
        fulfillmentNumber: {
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

        allocation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPOrderAllocation",
            required: true,
            unique: true,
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

        confirmedQuantity: {
            type: Number,
            required: true,
            min: 0.001,
        },

        quantityUnit: {
            type: String,
            enum: ["kg", "quintal", "tonne"],
            default: "tonne",
        },

        status: {
            type: String,
            enum: [
                "accepted",
                "preparing",
                "ready_for_inspection",
                "inspection_pending",
                "inspection_passed",
                "inspection_failed",
                "ready_for_pickup",
                "picked_up",
                "in_transit",
                "delivered",
                "cancelled",
            ],
            default: "accepted",
            index: true,
        },

        preparationStartedAt: {
            type: Date,
            default: null,
        },

        expectedReadyDate: {
            type: Date,
            default: null,
        },

        actualReadyDate: {
            type: Date,
            default: null,
        },

        inspection: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "QualityInspection",
            default: null,
        },

        shipment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Shipment",
            default: null,
        },

        acceptedAt: {
            type: Date,
            required: true,
        },

        dispatchedAt: {
            type: Date,
            default: null,
        },

        deliveredAt: {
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

shgFulfillmentSchema.index({
    shg: 1,
    status: 1,
    createdAt: -1,
});

shgFulfillmentSchema.index({
    buyerRequest: 1,
    status: 1,
});

module.exports = mongoose.model(
    "SHGFulfillment",
    shgFulfillmentSchema
);
