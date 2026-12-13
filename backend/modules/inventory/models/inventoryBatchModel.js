
const mongoose = require("mongoose");

const inventoryBatchSchema = new mongoose.Schema(
    {
        shg: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SHG",
            required: true,
            index: true,
        },

        batchNumber: {
            type: String,
            required: true,
            trim: true,
        },

        itemName: {
            type: String,
            required: true,
            trim: true,
        },

        category: {
            type: String,
            enum: ["raw_material", "finished_product"],
            required: true,
            index: true,
        },

        itemType: {
            type: String,
            trim: true,
            default: null,
            index: true,
        },

        // Links the batch to the master MFP product.
        mfpProduct: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPProduct",
            default: null,
            index: true,
        },

        // Grade assigned to this specific inventory batch.
        grade: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MFPGrade",
            default: null,
            index: true,
        },

        unit: {
            type: String,
            enum: [
                "kg",
                "gram",
                "litre",
                "ml",
                "metre",
                "piece",
                "dozen",
                "packet",
                "bundle",
                "quintal",
                "tonne",
            ],
            required: true,
        },

        quantityReceived: {
            type: Number,
            required: true,
            min: 0,
        },

        quantityAvailable: {
            type: Number,
            required: true,
            min: 0,
        },

        // Stock already committed to active allocations.
        quantityReserved: {
            type: Number,
            default: 0,
            min: 0,
        },

        reorderLevel: {
            type: Number,
            default: 0,
            min: 0,
        },

        unitCost: {
            type: Number,
            default: 0,
            min: 0,
        },

        supplierName: {
            type: String,
            trim: true,
            default: null,
        },

        storageLocation: {
            type: String,
            trim: true,
            default: "SHG premises",
        },

        receivedAt: {
            type: Date,
            default: Date.now,
        },

        expiryDate: {
            type: Date,
            default: null,
        },

        status: {
            type: String,
            enum: ["active", "depleted", "expired", "inactive"],
            default: "active",
            index: true,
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

inventoryBatchSchema.index(
    { shg: 1, batchNumber: 1 },
    { unique: true }
);

inventoryBatchSchema.index({
    shg: 1,
    category: 1,
    status: 1,
});

inventoryBatchSchema.index({
    mfpProduct: 1,
    grade: 1,
    status: 1,
});

module.exports = mongoose.model(
    "InventoryBatch",
    inventoryBatchSchema
);
