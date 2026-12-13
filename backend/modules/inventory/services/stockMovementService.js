const StockMovement = require("../models/stockMovementModel");
const AppError = require("../../../shared/utils/AppError");

// Create a stock movement record
const createStockMovement = async (movementData, session = null) => {
    const movement = new StockMovement(movementData);

    await movement.save(session ? { session } : {});

    return movement;
};

// Get movement history for an SHG
const getSHGMovementHistory = async (shgId, filters = {}) => {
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
    if (inventoryBatch) query.inventoryBatch = inventoryBatch;

    if (startDate || endDate) {
        query.movementDate = {};

        if (startDate) query.movementDate.$gte = new Date(startDate);
        if (endDate) query.movementDate.$lte = new Date(endDate);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [movements, total] = await Promise.all([
        StockMovement.find(query)
            .populate("inventoryBatch", "itemName batchNumber category unit")
            .populate("performedBy", "name phone")
            .sort({ movementDate: -1 })
            .skip(skip)
            .limit(Number(limit)),

        StockMovement.countDocuments(query)
    ]);

    return {
        movements,
        pagination: {
            total,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil(total / Number(limit))
        }
    };
};

// Get history for a particular inventory batch
const getBatchMovementHistory = async (shgId, batchId) => {
    return StockMovement.find({
        shg: shgId,
        inventoryBatch: batchId
    })
        .populate("performedBy", "name phone")
        .sort({ movementDate: -1 });
};

module.exports = {
    createStockMovement,
    getSHGMovementHistory,
    getBatchMovementHistory
};
