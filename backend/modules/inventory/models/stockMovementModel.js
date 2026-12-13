
const mongoose = require("mongoose");

const stockMovementSchema = new mongoose.Schema(
    {
        shg: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SHG",
            required: true,
            index: true
        },

        inventoryBatch: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "InventoryBatch",
            required: true,
            index: true
        },

        warehouse: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Warehouse",
            default: null
        },

        movementType: {
            type: String,
            enum: [
                "stock_in",
                "stock_out",
                "consumption",
                "adjustment",
                "transfer_in",
                "transfer_out",
                "return",
                "reservation",
                "reservation_release"
            ],
            required: true,
            index: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 0.001
        },

        previousQuantity: {
            type: Number,
            required: true,
            min: 0
        },

        newQuantity: {
            type: Number,
            required: true,
            min: 0
        },

        unit: {
            type: String,
            required: true,
            trim: true
        },

        source: {
            type: String,
            enum: [
                "shg",
                "warehouse",
                "supplier",
                "production",
                "order",
                "manual"
            ],
            default: "manual"
        },

        destination: {
            type: String,
            enum: [
                "shg",
                "warehouse",
                "production",
                "order",
                "buyer",
                "supplier",
                "other"
            ],
            default: "other"
        },

        referenceType: {
            type: String,
            enum: [
                "purchase",
                "production",
                "order",
                "warehouse_transfer",
                "manual_adjustment",
                "allocation",
                "return",
                "other"
            ],
            default: "other"
        },

        referenceId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        remarks: {
            type: String,
            trim: true,
            default: null
        },

        movementDate: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

stockMovementSchema.index({
    shg: 1,
    movementDate: -1
});

stockMovementSchema.index({
    inventoryBatch: 1,
    movementDate: -1
});

stockMovementSchema.index({
    movementType: 1,
    movementDate: -1
});

module.exports = mongoose.model(
    "StockMovement",
    stockMovementSchema
);
