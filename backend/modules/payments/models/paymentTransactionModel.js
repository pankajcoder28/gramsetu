
const mongoose = require("mongoose");

const paymentTransactionSchema = new mongoose.Schema(
    {
        transactionReference: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
        },

        buyer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        checkoutReference: {
            type: String,
            trim: true,
            default: null,
            index: true,
        },

        amount: {
            type: Number,
            required: true,
            min: 0,
        },

        currency: {
            type: String,
            default: "INR",
            uppercase: true,
            trim: true,
        },

        paymentMethod: {
            type: String,
            enum: [
                "upi",
                "card",
                "netbanking",
                "wallet",
                "cod",
                "other",
            ],
            default: "other",
        },

        paymentGateway: {
            type: String,
            trim: true,
            default: null,
        },

        gatewayOrderId: {
            type: String,
            default: null,
            index: true,
        },

        gatewayPaymentId: {
            type: String,
            default: null,
            index: true,
        },

        gatewaySignature: {
            type: String,
            default: null,
            select: false,
        },

        status: {
            type: String,
            enum: [
                "pending",
                "processing",
                "paid",
                "failed",
                "cancelled",
                "refund_pending",
                "partially_refunded",
                "refunded",
            ],
            default: "pending",
            index: true,
        },

        failureReason: {
            type: String,
            default: null,
        },

        paidAt: {
            type: Date,
            default: null,
        },

        failedAt: {
            type: Date,
            default: null,
        },

        refundedAt: {
            type: Date,
            default: null,
        },

        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: true,
    }
);

paymentTransactionSchema.index({
    buyer: 1,
    createdAt: -1,
});

paymentTransactionSchema.index({
    status: 1,
    createdAt: -1,
});

module.exports = mongoose.model(
    "PaymentTransaction",
    paymentTransactionSchema
);
