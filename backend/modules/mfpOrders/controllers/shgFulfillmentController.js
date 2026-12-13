
const mongoose = require("mongoose");

const SHGFulfillment = require("../models/shgFulfillmentModel");
const MFPOrderAllocation = require("../models/mfpOrderAllocationModel");
const SHG = require("../../shgs/models/shgModel");

const AppError = require("../../../shared/utils/AppError");
const catchAsync = require("../../../shared/utils/catchAsync");

const getMyFulfillments = catchAsync(async (req, res) => {
    const shg = await SHG.findOne({
        user: req.user._id,
    }).select("_id").lean();

    if (!shg) {
        throw new AppError("SHG profile not found", 404);
    }

    const fulfillments = await SHGFulfillment.find({
        shg: shg._id,
    })
        .populate("buyerRequest", "requestNumber requestedQuantity quantityUnit deliveryLocation")
        .populate("mfpProduct", "name code")
        .populate("grade", "name code")
        .populate("allocation", "allocationNumber allocatedQuantity acceptedQuantity quantityUnit status")
        .sort({ createdAt: -1 })
        .lean();

    return res.status(200).json({
        success: true,
        data: fulfillments,
    });
});

const getFulfillmentById = catchAsync(async (req, res) => {
    const { fulfillmentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(fulfillmentId)) {
        throw new AppError("Invalid fulfillment ID", 400);
    }

    const shg = await SHG.findOne({
        user: req.user._id,
    }).select("_id").lean();

    if (!shg) {
        throw new AppError("SHG profile not found", 404);
    }

    const fulfillment = await SHGFulfillment.findOne({
        _id: fulfillmentId,
        shg: shg._id,
    })
        .populate("buyerRequest")
        .populate("mfpProduct", "name code")
        .populate("grade", "name code")
        .populate("allocation")
        .populate("inspection")
        .populate("shipment")
        .lean();

    if (!fulfillment) {
        throw new AppError("Fulfillment not found", 404);
    }

    return res.status(200).json({
        success: true,
        data: fulfillment,
    });
});

const updatePreparationStatus = catchAsync(async (req, res) => {
    const { fulfillmentId } = req.params;
    const { status, expectedReadyDate, notes } = req.body;

    const allowedStatuses = ["preparing", "ready_for_inspection"];

    if (!allowedStatuses.includes(status)) {
        throw new AppError("Invalid preparation status", 400);
    }

    const shg = await SHG.findOne({
        user: req.user._id,
    }).select("_id").lean();

    if (!shg) {
        throw new AppError("SHG profile not found", 404);
    }

    const fulfillment = await SHGFulfillment.findOne({
        _id: fulfillmentId,
        shg: shg._id,
    });

    if (!fulfillment) {
        throw new AppError("Fulfillment not found", 404);
    }

    const allowedCurrentStatuses = [
        "accepted",
        "preparing",
        "ready_for_inspection",
    ];

    if (!allowedCurrentStatuses.includes(fulfillment.status)) {
        throw new AppError(
            "Preparation status cannot be changed at this stage",
            409
        );
    }

    fulfillment.status = status;

    if (expectedReadyDate) {
        const readyDate = new Date(expectedReadyDate);

        if (Number.isNaN(readyDate.getTime())) {
            throw new AppError("Invalid expected ready date", 400);
        }

        fulfillment.expectedReadyDate = readyDate;
    }

    if (notes !== undefined) {
        fulfillment.notes = notes;
    }

    await fulfillment.save();

    return res.status(200).json({
        success: true,
        message: "Fulfillment preparation status updated",
        data: fulfillment,
    });
});

const markReadyForPickup = catchAsync(async (req, res) => {
    const { fulfillmentId } = req.params;

    const shg = await SHG.findOne({
        user: req.user._id,
    }).select("_id").lean();

    if (!shg) {
        throw new AppError("SHG profile not found", 404);
    }

    const fulfillment = await SHGFulfillment.findOne({
        _id: fulfillmentId,
        shg: shg._id,
    });

    if (!fulfillment) {
        throw new AppError("Fulfillment not found", 404);
    }

    if (fulfillment.status !== "inspection_passed") {
        throw new AppError(
            "Fulfillment must pass quality inspection before pickup readiness",
            409
        );
    }

    fulfillment.status = "ready_for_pickup";

    await fulfillment.save();

    return res.status(200).json({
        success: true,
        message: "Fulfillment marked ready for pickup",
        data: fulfillment,
    });
});

const getAdminFulfillments = catchAsync(async (req, res) => {
    const {
        status,
        shgId,
        buyerRequestId,
        page = 1,
        limit = 20,
    } = req.query;

    const filter = {};

    if (status) {
        filter.status = status;
    }

    if (shgId) {
        if (!mongoose.Types.ObjectId.isValid(shgId)) {
            throw new AppError("Invalid SHG ID", 400);
        }

        filter.shg = shgId;
    }

    if (buyerRequestId) {
        if (!mongoose.Types.ObjectId.isValid(buyerRequestId)) {
            throw new AppError("Invalid buyer request ID", 400);
        }

        filter.buyerRequest = buyerRequestId;
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [fulfillments, total] = await Promise.all([
        SHGFulfillment.find(filter)
            .populate("shg", "name groupName")
            .populate("buyerRequest", "requestNumber requestedQuantity quantityUnit status")
            .populate("mfpProduct", "name code")
            .populate("grade", "name code")
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * pageSize)
            .limit(pageSize)
            .lean(),

        SHGFulfillment.countDocuments(filter),
    ]);

    return res.status(200).json({
        success: true,
        data: fulfillments,
        pagination: {
            total,
            page: pageNumber,
            limit: pageSize,
            totalPages: Math.ceil(total / pageSize),
        },
    });
});

module.exports = {
    getMyFulfillments,
    getFulfillmentById,
    updatePreparationStatus,
    markReadyForPickup,
    getAdminFulfillments,
};
