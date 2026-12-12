
const mongoose = require("mongoose");

const artisanOrderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ArtisanProduct",
            required: true,
        },
        productName: {
            type: String,
            required: true,
            trim: true,
        },
        productImage: {
            type: String,
            default: null,
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    { _id: false }
);

const deliveryAddressSchema = new mongoose.Schema(
    {
        recipientName: {
            type: String,
            required: true,
            trim: true,
        },
        phone: {
            type: String,
            required: true,
            trim: true,
        },
        addressLine1: {
            type: String,
            required: true,
            trim: true,
        },
        addressLine2: {
            type: String,
            default: null,
            trim: true,
        },
        village: {
            type: String,
            default: null,
            trim: true,
        },
        city: {
            type: String,
            required: true,
            trim: true,
        },
        district: {
            type: String,
            default: null,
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
    },
    { _id: false }
);

const artisanOrderSchema = new mongoose.Schema(
    {
        orderNumber: {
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

        artisan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Artisan",
            required: true,
            index: true,
        },

        // Groups artisan-specific orders from one buyer checkout.
        checkoutReference: {
            type: String,
            required: true,
        },

        items: {
            type: [artisanOrderItemSchema],
            required: true,
            validate: {
                validator: (items) => items.length > 0,
                message: "An artisan order must contain at least one item.",
            },
        },

        deliveryAddress: {
            type: deliveryAddressSchema,
            required: true,
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },

        deliveryCharge: {
            type: Number,
            default: 0,
            min: 0,
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0,
        },

        payment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "PaymentTransaction",
            default: null,
        },

        paymentStatus: {
            type: String,
            enum: [
                "pending",
                "paid",
                "failed",
                "refund_pending",
                "refunded",
                "partially_refunded",
            ],
            default: "pending",
            index: true,
        },

        orderStatus: {
            type: String,
            enum: [
                "pending_acceptance",
                "accepted",
                "rejected",
                "preparing",
                "packed",
                "shipped",
                "delivered",
                "cancelled",
            ],
            default: "pending_acceptance",
            index: true,
        },

        acceptanceDeadline: {
            type: Date,
            required: true,
            index: true,
        },

        acceptedAt: {
            type: Date,
            default: null,
        },

        rejectedAt: {
            type: Date,
            default: null,
        },

        rejectionReason: {
            type: String,
            default: null,
        },

        cancelledAt: {
            type: Date,
            default: null,
        },

        cancellationReason: {
            type: String,
            default: null,
        },

        preparationTimeDays: {
            type: Number,
            min: 0,
            default: 0,
        },

        bufferTimeDays: {
            type: Number,
            min: 0,
            default: 0,
        },

        pickupDate: {
            type: Date,
            default: null,
        },

        shipment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Shipment",
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Artisan order lookup and deadline processing.
artisanOrderSchema.index({
    artisan: 1,
    orderStatus: 1,
    acceptanceDeadline: 1,
});

// Buyer order history.
artisanOrderSchema.index({
    buyer: 1,
    createdAt: -1,
});

// Global deadline processing.
artisanOrderSchema.index({
    orderStatus: 1,
    acceptanceDeadline: 1,
});

// Checkout grouping.
artisanOrderSchema.index({
    checkoutReference: 1,
});

module.exports = mongoose.model("ArtisanOrder", artisanOrderSchema);
