
const mongoose = require("mongoose");
const StockMovement = require("../models/stockMovementModel");
const AppError = require("../../../shared/utils/AppError");

const createStockMovement = async (movementData, session = null) => {
    const {
        shg,
        inventoryBatch,
        movementType,
        quantity,
        previousQuantity,
        newQuantity,
        unit,
        source,
        destination,
        referenceType,
        referenceId,
        performedBy,
        remarks
    } = movementData;

    if (!mongoose.isValidObjectId(shg)) {
        throw new AppError("Invalid SHG ID.", 400);
    }

    if (!mongoose.isValidObjectId(inventoryBatch)) {
        throw new AppError("Invalid inventory batch ID.", 400);
    }

    if (!Number.isFinite(Number(quantity)) || Number(quantity) <= 0) {
        throw new AppError("Movement quantity must be greater than zero.", 400);
    }

    if (!Number.isFinite(Number(previousQuantity)) ||
        Number(previousQuantity) < 0 ||
        !Number.isFinite(Number(newQuantity)) ||
        Number(newQuantity) < 0) {
        throw new AppError("Invalid stock movement quantities.", 400);
    }

    const movement = new StockMovement({
        shg,
        inventoryBatch,
        movementType,
        quantity,
        previousQuantity,
        newQuantity,
        unit,
        source,
        destination,
        referenceType,
        referenceId: referenceId || null,
        performedBy,
        remarks: remarks || null
    });

    await movement.save(session ? { session } : undefined);

    return movement;
};

const getStockMovements = async (shgId, filters = {}) => {
    if (!mongoose.isValidObjectId(shgId)) {
        throw new AppError("Invalid SHG ID.", 400);
    }

    const {
        movementType,
        inventoryBatch,
        startDate,
        endDate,
        page = 1,
        limit = 20
    } = filters;

    const query = { shg: shgId };

    if (movementType) query.movementType = movementType;

    if (inventoryBatch) {
        if (!mongoose.isValidObjectId(inventoryBatch)) {
            throw new AppError("Invalid inventory batch ID.", 400);
        }

        query.inventoryBatch = inventoryBatch;
    }

    if (startDate || endDate) {
        query.createdAt = {};

        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 20));

    const [movements, total] = await Promise.all([
        StockMovement.find(query)
            .populate("inventoryBatch", "batchNumber itemName")
            .populate("performedBy", "name")
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * pageLimit)
            .limit(pageLimit),

        StockMovement.countDocuments(query)
    ]);

    return {
        movements,
        pagination: {
            total,
            page: pageNumber,
            limit: pageLimit,
            totalPages: Math.ceil(total / pageLimit)
        }
    };
};

module.exports = {
    createStockMovement,
    getStockMovements
};
