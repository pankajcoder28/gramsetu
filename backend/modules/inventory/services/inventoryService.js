
const mongoose = require("mongoose");

const InventoryBatch = require("../models/inventoryBatchModel");
const SHG = require("../../shgs/models/shgModel");

const { createStockMovement } = require("./stockMovementService");
const AppError = require("../../../shared/utils/AppError");

// Get the approved SHG profile belonging to the logged-in user
const getSHGForUser = async (userId) => {
    const shg = await SHG.findOne({
        user: userId,
        verificationStatus: "approved",
        isActive: true
    });

    if (!shg) {
        throw new AppError("Approved SHG profile not found.", 404);
    }

    return shg;
};

// Add a new stock batch
const addStock = async (userId, stockData) => {
    const shg = await getSHGForUser(userId);

    const {
        batchNumber,
        itemName,
        category,
        itemType,
        unit,
        quantityReceived,
        reorderLevel,
        unitCost,
        supplierName,
        storageLocation,
        receivedAt,
        expiryDate,
        notes
    } = stockData;

    if (!Number.isFinite(Number(quantityReceived)) ||
        Number(quantityReceived) <= 0) {
        throw new AppError("Received quantity must be greater than zero.", 400);
    }

    const existingBatch = await InventoryBatch.findOne({
        shg: shg._id,
        batchNumber
    });

    if (existingBatch) {
        throw new AppError("This batch number already exists for your SHG.", 409);
    }

    const batch = await InventoryBatch.create({
        shg: shg._id,
        batchNumber,
        itemName,
        category,
        itemType,
        unit,
        quantityReceived,
        quantityAvailable: quantityReceived,
        reorderLevel,
        unitCost,
        supplierName,
        storageLocation,
        receivedAt,
        expiryDate,
        notes,
        status: "active"
    });

    try {
        await createStockMovement({
            shg: shg._id,
            inventoryBatch: batch._id,
            movementType: "stock_in",
            quantity: quantityReceived,
            previousQuantity: 0,
            newQuantity: quantityReceived,
            unit,
            source: supplierName ? "supplier" : "manual",
            destination: "shg",
            referenceType: "purchase",
            performedBy: userId,
            remarks: "Initial stock received."
        });
    } catch (error) {
        // Remove the batch if its initial movement record cannot be saved.
        await InventoryBatch.deleteOne({ _id: batch._id });
        throw error;
    }

    return batch;
};

// Get all inventory batches belonging to the SHG
const getInventory = async (userId, filters = {}) => {
    const shg = await getSHGForUser(userId);

    const {
        category,
        status,
        search,
        lowStock,
        page = 1,
        limit = 20
    } = filters;

    const query = { shg: shg._id };

    if (category) query.category = category;
    if (status) query.status = status;

    if (search) {
        query.itemName = {
            $regex: search,
            $options: "i"
        };
    }

    if (lowStock === "true" || lowStock === true) {
        query.$expr = {
            $lte: ["$quantityAvailable", "$reorderLevel"]
        };

        query.status = "active";
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNumber - 1) * pageLimit;

    const [batches, total] = await Promise.all([
        InventoryBatch.find(query)
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(pageLimit),

        InventoryBatch.countDocuments(query)
    ]);

    return {
        batches,
        pagination: {
            total,
            page: pageNumber,
            limit: pageLimit,
            totalPages: Math.ceil(total / pageLimit)
        }
    };
};

// Get one batch belonging to the logged-in SHG
const getInventoryBatch = async (userId, batchId) => {
    if (!mongoose.isValidObjectId(batchId)) {
        throw new AppError("Invalid inventory batch ID.", 400);
    }

    const shg = await getSHGForUser(userId);

    const batch = await InventoryBatch.findOne({
        _id: batchId,
        shg: shg._id
    });

    if (!batch) {
        throw new AppError("Inventory batch not found.", 404);
    }

    return batch;
};

// Consume stock, normally for production
const consumeStock = async (userId, batchId, quantity, remarks = null) => {
    if (!mongoose.isValidObjectId(batchId)) {
        throw new AppError("Invalid inventory batch ID.", 400);
    }

    const amount = Number(quantity);

    if (!Number.isFinite(amount) || amount <= 0) {
        throw new AppError("Consumption quantity must be greater than zero.", 400);
    }

    const shg = await getSHGForUser(userId);

    const batch = await InventoryBatch.findOne({
        _id: batchId,
        shg: shg._id,
        status: "active"
    });

    if (!batch) {
        throw new AppError("Active inventory batch not found.", 404);
    }

    const previousQuantity = batch.quantityAvailable;

    if (previousQuantity < amount) {
        throw new AppError("Insufficient stock available.", 400);
    }

    const newQuantity = previousQuantity - amount;

    // Conditional update prevents stock from becoming negative.
    const updatedBatch = await InventoryBatch.findOneAndUpdate(
        {
            _id: batch._id,
            shg: shg._id,
            status: "active",
            quantityAvailable: { $gte: amount }
        },
        {
            $inc: { quantityAvailable: -amount },
            $set: {
                status: newQuantity === 0 ? "depleted" : "active"
            }
        },
        { new: true, runValidators: true }
    );

    if (!updatedBatch) {
        throw new AppError(
            "Stock changed during this request. Refresh and try again.",
            409
        );
    }

    try {
        await createStockMovement({
            shg: shg._id,
            inventoryBatch: batch._id,
            movementType: "consumption",
            quantity: amount,
            previousQuantity,
            newQuantity,
            unit: batch.unit,
            source: "shg",
            destination: "production",
            referenceType: "production",
            performedBy: userId,
            remarks
        });
    } catch (error) {
        // Compensate if movement history could not be recorded.
        await InventoryBatch.updateOne(
            { _id: batch._id, shg: shg._id },
            {
                $inc: { quantityAvailable: amount },
                $set: { status: "active" }
            }
        );

        throw error;
    }

    return updatedBatch;
};

// Manually adjust the available quantity of a batch
const adjustStock = async (userId, batchId, newQuantity, remarks) => {
    if (!mongoose.isValidObjectId(batchId)) {
        throw new AppError("Invalid inventory batch ID.", 400);
    }

    const amount = Number(newQuantity);

    if (!Number.isFinite(amount) || amount < 0) {
        throw new AppError("Adjusted quantity cannot be negative.", 400);
    }

    if (!remarks || !remarks.trim()) {
        throw new AppError("A reason for stock adjustment is required.", 400);
    }

    const shg = await getSHGForUser(userId);

    const batch = await InventoryBatch.findOne({
        _id: batchId,
        shg: shg._id,
        status: { $in: ["active", "depleted"] }
    });

    if (!batch) {
        throw new AppError("Inventory batch not found.", 404);
    }

    const previousQuantity = batch.quantityAvailable;
    const difference = Math.abs(amount - previousQuantity);

    if (difference === 0) {
        throw new AppError("New quantity is the same as current quantity.", 400);
    }

    const updatedBatch = await InventoryBatch.findOneAndUpdate(
        {
            _id: batch._id,
            shg: shg._id,
            quantityAvailable: previousQuantity
        },
        {
            $set: {
                quantityAvailable: amount,
                status: amount === 0 ? "depleted" : "active"
            }
        },
        { new: true, runValidators: true }
    );

    if (!updatedBatch) {
        throw new AppError(
            "Stock changed during this request. Refresh and try again.",
            409
        );
    }

    try {
        await createStockMovement({
            shg: shg._id,
            inventoryBatch: batch._id,
            movementType: "adjustment",
            quantity: difference,
            previousQuantity,
            newQuantity: amount,
            unit: batch.unit,
            source: "manual",
            destination: "shg",
            referenceType: "manual_adjustment",
            performedBy: userId,
            remarks
        });
    } catch (error) {
        // Restore the previous quantity if history recording fails.
        await InventoryBatch.updateOne(
            {
                _id: batch._id,
                shg: shg._id,
                quantityAvailable: amount
            },
            {
                $set: {
                    quantityAvailable: previousQuantity,
                    status: previousQuantity === 0 ? "depleted" : "active"
                }
            }
        );

        throw error;
    }

    return updatedBatch;
};

module.exports = {
    addStock,
    getInventory,
    getInventoryBatch,
    consumeStock,
    adjustStock,
    getSHGForUser
};
