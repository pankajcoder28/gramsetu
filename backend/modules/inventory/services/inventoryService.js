
const mongoose = require("mongoose");

const InventoryBatch = require("../models/inventoryBatchModel");
const MFPProduct = require("../../mfp/models/mfpProductModel");
const MFPGrade = require("../../mfp/models/mfpGradeModel");
const SHG = require("../../shgs/models/shgModel");

const { createStockMovement } = require("./stockMovementService");
const AppError = require("../../../shared/utils/AppError");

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

const addStock = async (userId, stockData) => {
    const shg = await getSHGForUser(userId);

    const {
        batchNumber,
        itemName,
        category,
        itemType,
        mfpProduct,
        grade,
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

    const amount = Number(quantityReceived);

    if (!Number.isFinite(amount) || amount <= 0) {
        throw new AppError("Received quantity must be greater than zero.", 400);
    }

    if (category === "raw_material" && (!mfpProduct || !grade)) {
        throw new AppError(
            "MFP product and grade are required for raw material inventory.",
            400
        );
    }

    if (category === "raw_material") {
        const [productExists, gradeExists] = await Promise.all([
            mongoose.model("MFPProduct").exists({
                _id: mfpProduct,
                isActive: true
            }),
            mongoose.model("MFPGrade").exists({
                _id: grade,
                mfpProduct,
                isActive: true
            })
        ]);

        if (!productExists || !gradeExists) {
            throw new AppError("Invalid MFP product or grade.", 400);
        }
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
        mfpProduct: mfpProduct || null,
        grade: grade || null,
        unit,
        quantityReceived: amount,
        quantityAvailable: amount,
        quantityReserved: 0,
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
            quantity: amount,
            previousQuantity: 0,
            newQuantity: amount,
            unit,
            source: supplierName ? "supplier" : "manual",
            destination: "shg",
            referenceType: "purchase",
            performedBy: userId,
            remarks: "Initial stock received."
        });
    } catch (error) {
        await InventoryBatch.deleteOne({ _id: batch._id });
        throw error;
    }

    return batch;
};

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
        query.itemName = { $regex: search, $options: "i" };
    }

    if (lowStock === "true" || lowStock === true) {
        query.$expr = {
            $lte: [
                {
                    $subtract: [
                        "$quantityAvailable",
                        { $ifNull: ["$quantityReserved", 0] }
                    ]
                },
                "$reorderLevel"
            ]
        };

        query.status = "active";
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNumber - 1) * pageLimit;

    const [batches, total] = await Promise.all([
        InventoryBatch.find(query)
            .populate("mfpProduct", "name code")
            .populate("grade", "name code")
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

const getMFPProducts = async () => {
    return MFPProduct.find({ isActive: true })
        .select("name code description standardUnit")
        .sort({ name: 1 });
};

const getMFPGrades = async (productId) => {
    if (!mongoose.isValidObjectId(productId)) {
        throw new AppError("Invalid MFP product ID.", 400);
    }

    const productExists = await MFPProduct.exists({
        _id: productId,
        isActive: true
    });

    if (!productExists) {
        throw new AppError("MFP product not found.", 404);
    }

    return MFPGrade.find({
        mfpProduct: productId,
        isActive: true
    })
        .select("name code description qualityParameters")
        .sort({ name: 1 });
};

const getInventoryBatch = async (userId, batchId) => {
    if (!mongoose.isValidObjectId(batchId)) {
        throw new AppError("Invalid inventory batch ID.", 400);
    }

    const shg = await getSHGForUser(userId);

    const batch = await InventoryBatch.findOne({
        _id: batchId,
        shg: shg._id
    })
        .populate("mfpProduct", "name code")
        .populate("grade", "name code");

    if (!batch) {
        throw new AppError("Inventory batch not found.", 404);
    }

    return batch;
};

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
    const reservedQuantity = batch.quantityReserved || 0;
    const unreservedQuantity = previousQuantity - reservedQuantity;

    if (unreservedQuantity < amount) {
        throw new AppError("Insufficient unreserved stock.", 400);
    }

    const newQuantity = previousQuantity - amount;

    const updatedBatch = await InventoryBatch.findOneAndUpdate(
        {
            _id: batch._id,
            shg: shg._id,
            status: "active",
            quantityAvailable: { $gte: amount },
            $expr: {
                $gte: [
                    {
                        $subtract: [
                            "$quantityAvailable",
                            { $ifNull: ["$quantityReserved", 0] }
                        ]
                    },
                    amount
                ]
            }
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
        await InventoryBatch.updateOne(
            { _id: batch._id, shg: shg._id },
            { $inc: { quantityAvailable: amount } }
        );

        throw error;
    }

    return updatedBatch;
};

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
    const reservedQuantity = batch.quantityReserved || 0;

    if (amount < reservedQuantity) {
        throw new AppError(
            "Adjusted quantity cannot be lower than reserved stock.",
            400
        );
    }

    const difference = Math.abs(amount - previousQuantity);

    if (difference === 0) {
        throw new AppError("New quantity is the same as current quantity.", 400);
    }

    const updatedBatch = await InventoryBatch.findOneAndUpdate(
        {
            _id: batch._id,
            shg: shg._id,
            quantityAvailable: previousQuantity,
            quantityReserved: reservedQuantity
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
    getMFPProducts,
    getMFPGrades,
    getInventoryBatch,
    consumeStock,
    adjustStock,
    getSHGForUser
};
