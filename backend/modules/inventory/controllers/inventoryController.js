
const catchAsync = require("../../../shared/utils/catchAsync");

const inventoryService = require("../services/inventoryService");
const stockMovementService = require("../services/stockMovementService");

// Add stock to SHG inventory
const addStock = catchAsync(async (req, res) => {
    const batch = await inventoryService.addStock(
        req.user._id,
        req.body
    );

    res.status(201).json({
        success: true,
        message: "Stock added successfully.",
        data: batch
    });
});

// Get SHG inventory
const getInventory = catchAsync(async (req, res) => {
    const result = await inventoryService.getInventory(
        req.user._id,
        req.query
    );

    res.status(200).json({
        success: true,
        data: result.batches,
        pagination: result.pagination
    });
});

const getMFPProducts = catchAsync(async (req, res) => {
    const products = await inventoryService.getMFPProducts();

    res.status(200).json({
        success: true,
        data: products
    });
});

const getMFPGrades = catchAsync(async (req, res) => {
    const grades = await inventoryService.getMFPGrades(
        req.params.productId
    );

    res.status(200).json({
        success: true,
        data: grades
    });
});

// Get one inventory batch
const getInventoryBatch = catchAsync(async (req, res) => {
    const batch = await inventoryService.getInventoryBatch(
        req.user._id,
        req.params.batchId
    );

    res.status(200).json({
        success: true,
        data: batch
    });
});

// Consume stock for production
const consumeStock = catchAsync(async (req, res) => {
    const { quantity, remarks } = req.body;

    const batch = await inventoryService.consumeStock(
        req.user._id,
        req.params.batchId,
        quantity,
        remarks
    );

    res.status(200).json({
        success: true,
        message: "Stock consumed successfully.",
        data: batch
    });
});

// Adjust stock quantity
const adjustStock = catchAsync(async (req, res) => {
    const { newQuantity, remarks } = req.body;

    const batch = await inventoryService.adjustStock(
        req.user._id,
        req.params.batchId,
        newQuantity,
        remarks
    );

    res.status(200).json({
        success: true,
        message: "Stock adjusted successfully.",
        data: batch
    });
});

// Get movement history for the SHG
const getMovementHistory = catchAsync(async (req, res) => {
    const shg = await inventoryService.getSHGForUser(req.user._id);

    const result = await stockMovementService.getStockMovements(
        shg._id,
        req.query
    );

    res.status(200).json({
        success: true,
        data: result.movements,
        pagination: result.pagination
    });
});

// Get movement history for one batch
const getBatchMovementHistory = catchAsync(async (req, res) => {
    const batch = await inventoryService.getInventoryBatch(
        req.user._id,
        req.params.batchId
    );

    const result = await stockMovementService.getStockMovements(
        batch.shg,
        { inventoryBatch: batch._id, page: 1, limit: 100 }
    );

    res.status(200).json({
        success: true,
        data: result.movements,
        pagination: result.pagination
    });
});

module.exports = {
    addStock,
    getInventory,
    getMFPProducts,
    getMFPGrades,
    getInventoryBatch,
    consumeStock,
    adjustStock,
    getMovementHistory,
    getBatchMovementHistory
};
