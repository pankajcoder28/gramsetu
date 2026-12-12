
const artisanOrderService = require("../services/artisanOrderService");
const catchAsync = require("../../../shared/utils/catchAsync");

const createOrder = catchAsync(async (req, res) => {
    const result = await artisanOrderService.createArtisanOrders({
        buyerId: req.user._id,
        items: req.body.items,
        deliveryAddress: req.body.deliveryAddress,
        paymentTransactionId: req.body.paymentTransactionId,
    });

    return res.status(201).json({
        success: true,
        message: "Artisan orders created successfully",
        data: result,
    });
});

// GET buyer's order history
const getMyOrders = catchAsync(async (req, res) => {
    const result = await artisanOrderService.getBuyerOrders({
        buyerId: req.user._id,
        page: req.query.page,
        limit: req.query.limit,
        status: req.query.status,
    });

    return res.status(200).json({
        success: true,
        message: "Buyer orders retrieved successfully",
        data: result,
    });
});

// GET individual buyer order details
const getMyOrderById = catchAsync(async (req, res) => {
    const order = await artisanOrderService.getBuyerOrderById({
        buyerId: req.user._id,
        orderId: req.params.orderId,
    });

    return res.status(200).json({
        success: true,
        message: "Order details retrieved successfully",
        data: { order },
    });
});

module.exports = {
    createOrder,
    getMyOrders,
    getMyOrderById,
};
