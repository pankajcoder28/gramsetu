
const mongoose = require("mongoose");

// ==========================================
// PRODUCT IMAGE SCHEMA
// ==========================================

const productImageSchema = new mongoose.Schema(
    {
        fileId: {
            type: String,
            required: true,
        },

        url: {
            type: String,
            required: true,
        },

        filePath: {
            type: String,
            default: null,
        },

        originalName: {
            type: String,
            required: true,
        },
    },
    { _id: false }
);

// ==========================================
// ARTISAN PRODUCT SCHEMA
// ==========================================

const artisanProductSchema = new mongoose.Schema(
    {
        // Artisan who owns the product
        artisan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Artisan",
            required: true,
            index: true,
        },

        // Unique product identification
        sku: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
            uppercase: true,
        },

        // Basic product information
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150,
        },

        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000,
        },

        category: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },

        // Pricing
        price: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: (value) =>
                    Number.isFinite(value) &&
                    Math.round(value * 100) === value * 100,
                message: "Price can have a maximum of 2 decimal places",
            },
        },

        // Available inventory
        availableQuantity: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
            validate: {
                validator: Number.isInteger,
                message: "Available quantity must be a whole number",
            },
        },

        // Time required to manufacture the product
        makingDurationDays: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Making duration must be a whole number",
            },
        },

        // Raw materials used
        materials: {
            type: [String],
            default: [],
        },

        // Product dimensions
        dimensions: {
            length: {
                type: Number,
                min: 0,
                default: null,
            },

            width: {
                type: Number,
                min: 0,
                default: null,
            },

            height: {
                type: Number,
                min: 0,
                default: null,
            },

            unit: {
                type: String,
                enum: ["cm", "inch"],
                default: "cm",
            },
        },

        // Product weight
        weight: {
            value: {
                type: Number,
                min: 0,
                default: null,
            },

            unit: {
                type: String,
                enum: ["g", "kg"],
                default: "g",
            },
        },

        // Product images
        images: {
            type: [productImageSchema],
            validate: {
                validator: (images) => images.length <= 5,
                message: "Maximum 5 product images are allowed",
            },
            default: [],
        },

        // Product approval workflow
        approvalStatus: {
            type: String,
            enum: ["draft", "pending", "approved", "rejected"],
            default: "draft",
            index: true,
        },

        adminRemarks: {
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

        // Storefront visibility
        isActive: {
            type: Boolean,
            default: true,
            index: true,
        },
    },
    {
        timestamps: true,
    }
);

// ==========================================
// INDEXES
// ==========================================

// Artisan product listing and approval filtering
artisanProductSchema.index({
    artisan: 1,
    approvalStatus: 1,
});

// Public storefront product filtering
artisanProductSchema.index({
    approvalStatus: 1,
    isActive: 1,
    category: 1,
});

// Recent products
artisanProductSchema.index({
    createdAt: -1,
});

module.exports = mongoose.model(
    "ArtisanProduct",
    artisanProductSchema
);
