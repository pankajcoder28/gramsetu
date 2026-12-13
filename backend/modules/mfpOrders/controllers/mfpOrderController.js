
const mongoose = require("mongoose");

const {
    getBuyerMFPOrders,
    getBuyerMFPOrderById,
    getMFPOrderByRequestId,
} = require("../services/mfpOrderService");

const MFPOrder = require("../models/mfpOrderModel");

const AppError = require("../../../shared/utils/AppError");
const catchAsync = require("../../../shared/utils/catchAsync");

const getMyMFPOrders = catchAsync(async (req, res) => {
    const result = await getBuyerMFPOrders({
        buyerId: req.user._id,
        page: req.query.page,
        limit: req.query.limit,
        status: req.query.status,
    });

    return res.status(200).json({
        success: true,
        data: result,
    });
});

const getMyMFPOrderById = catchAsync(async (req, res) => {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new AppError("Invalid MFP order ID", 400);
    }

    const order = await getBuyerMFPOrderById({
        orderId,
        buyerId: req.user._id,
    });

    if (!order) {
        throw new AppError("MFP order not found", 404);
    }

    return res.status(200).json({
        success: true,
        data: order,
    });
});

const getMyMFPOrderByRequestId = catchAsync(async (req, res) => {
    const order = await getMFPOrderByRequestId({
        buyerRequestId: req.params.buyerRequestId,
        buyerId: req.user._id,
    });

    return res.status(200).json({
        success: true,
        data: order,
    });
});

const getAllMFPOrders = catchAsync(async (req, res) => {
    const {
        status,
        paymentStatus,
        buyerId,
        page = 1,
        limit = 20,
    } = req.query;

    const filter = {};

    if (status) {
        filter.status = status;
    }

    if (paymentStatus) {
        filter.paymentStatus = paymentStatus;
    }

    if (buyerId) {
        if (!mongoose.Types.ObjectId.isValid(buyerId)) {
            throw new AppError("Invalid buyer ID", 400);
        }

        filter.buyer = buyerId;
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [orders, total] = await Promise.all([
        MFPOrder.find(filter)
            .populate("buyer", "name phone email")
            .populate("buyerRequest", "requestNumber")
            .populate("mfpProduct", "name code")
            .populate("grade", "name code")
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * pageSize)
            .limit(pageSize)
            .lean(),

        MFPOrder.countDocuments(filter),
    ]);

    return res.status(200).json({
        success: true,
        data: orders,
        pagination: {
            total,
            page: pageNumber,
            limit: pageSize,
            totalPages: Math.ceil(total / pageSize),
        },
    });
});

const getAdminMFPOrderById = catchAsync(async (req, res) => {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new AppError("Invalid MFP order ID", 400);
    }

    const order = await MFPOrder.findById(orderId)
        .populate("buyer", "name phone email")
        .populate("buyerRequest")
        .populate("mfpProduct", "name code")
        .populate("grade", "name code")
        .lean();

    if (!order) {
        throw new AppError("MFP order not found", 404);
    }

    return res.status(200).json({
        success: true,
        data: order,
    });
});

module.exports = {
    getMyMFPOrders,
    getMyMFPOrderById,
    getMyMFPOrderByRequestId,
    getAllMFPOrders,
    getAdminMFPOrderById,
};
