
const mongoose = require("mongoose");

const MFPOrder = require("../models/mfpOrderModel");
const MFPBuyerRequest = require("../models/mfpBuyerRequestModel");

const {
    confirmMFPBuyerOrder,
} = require("./orderConfirmationService");

const AppError = require("../../../shared/utils/AppError");

const getBuyerMFPOrders = async ({
    buyerId,
    page = 1,
    limit = 10,
    status,
}) => {
    if (!mongoose.Types.ObjectId.isValid(buyerId)) {
        throw new AppError("Invalid buyer ID", 400);
    }

    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(
        Math.max(Number(limit) || 10, 1),
        100
    );

    const filter = {
        buyer: buyerId,
    };

    if (status) {
        filter.status = status;
    }

    const [orders, total] = await Promise.all([
        MFPOrder.find(filter)
            .populate("mfpProduct", "name code")
            .populate("grade", "name code")
            .populate("buyerRequest", "requestNumber status")
            .sort({ createdAt: -1 })
            .skip((safePage - 1) * safeLimit)
            .limit(safeLimit)
            .lean(),

        MFPOrder.countDocuments(filter),
    ]);

    return {
        orders,
        pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
        },
    };
};

const getBuyerMFPOrderById = async ({
    orderId,
    buyerId,
}) => {
    if (
        !mongoose.Types.ObjectId.isValid(orderId) ||
        !mongoose.Types.ObjectId.isValid(buyerId)
    ) {
        throw new AppError("Invalid order or buyer ID", 400);
    }

    const order = await MFPOrder.findOne({
        _id: orderId,
        buyer: buyerId,
    })
        .populate("mfpProduct", "name code description")
        .populate("grade", "name code description")
        .populate("buyerRequest", "requestNumber status")
        .populate("buyer", "name phone")
        .lean();

    if (!order) {
        throw new AppError("MFP order not found", 404);
    }

    return order;
};

const confirmBuyerRequestOrder = async ({
    buyerRequestId,
    buyerId,
}) => {
    if (
        !mongoose.Types.ObjectId.isValid(buyerRequestId) ||
        !mongoose.Types.ObjectId.isValid(buyerId)
    ) {
        throw new AppError("Invalid buyer request or buyer ID", 400);
    }

    const buyerRequest = await MFPBuyerRequest.findOne({
        _id: buyerRequestId,
        buyer: buyerId,
    }).lean();

    if (!buyerRequest) {
        throw new AppError(
            "MFP buyer request not found",
            404
        );
    }

    return confirmMFPBuyerOrder({
        buyerRequestId,
    });
};

const getMFPOrderByRequestId = async ({
    buyerRequestId,
    buyerId,
}) => {
    if (
        !mongoose.Types.ObjectId.isValid(buyerRequestId) ||
        !mongoose.Types.ObjectId.isValid(buyerId)
    ) {
        throw new AppError("Invalid buyer request or buyer ID", 400);
    }

    const order = await MFPOrder.findOne({
        buyerRequest: buyerRequestId,
        buyer: buyerId,
    })
        .populate("mfpProduct", "name code")
        .populate("grade", "name code")
        .populate("buyerRequest", "requestNumber status")
        .lean();

    if (!order) {
        throw new AppError("Confirmed MFP order not found", 404);
    }

    return order;
};

module.exports = {
    getBuyerMFPOrders,
    getBuyerMFPOrderById,
    confirmBuyerRequestOrder,
    getMFPOrderByRequestId,
};
