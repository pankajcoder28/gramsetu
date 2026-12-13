
const mongoose = require("mongoose");

const mfpOrderSchema = new mongoose.Schema(
    {
        orderNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
        },

        buyerRequest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPBuyerRequest",
            required: true,
            unique: true,
            index: true,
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
        },

        grade: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPGrade",
            required: true,
        },

        requestedQuantity: {
            type: Number,
            required: true,
            min: 0.001,
        },

        confirmedQuantity: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },

        quantityUnit: {
            type: String,
            enum: ["kg", "quintal", "tonne"],
            required: true,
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
                default: "",
            },
            village: {
                type: String,
                trim: true,
                default: "",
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
                        validator: (coordinates) =>
                            Array.isArray(coordinates) &&
                            coordinates.length === 2 &&
                            coordinates.every(Number.isFinite),
                        message: "Valid GeoJSON coordinates are required",
                    },
                },
            },
        },

        status: {
            type: String,
            enum: [
                "confirmed",
                "partially_confirmed",
                "processing",
                "ready_for_dispatch",
                "partially_dispatched",
                "dispatched",
                "partially_delivered",
                "delivered",
                "cancelled",
            ],
            default: "confirmed",
            index: true,
        },

        paymentStatus: {
            type: String,
            enum: [
                "pending",
                "paid",
                "partially_paid",
                "refunded",
                "partially_refunded",
            ],
            default: "pending",
            index: true,
        },

        confirmedAt: {
            type: Date,
            default: Date.now,
        },

        dispatchedAt: {
            type: Date,
            default: null,
        },

        deliveredAt: {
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
            default: "",
        },

        notes: {
            type: String,
            trim: true,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

mfpOrderSchema.index({
    buyer: 1,
    createdAt: -1,
});

mfpOrderSchema.index({
    "deliveryLocation.location": "2dsphere",
});

module.exports = mongoose.model("MFPOrder", mfpOrderSchema);
