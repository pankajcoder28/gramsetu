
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

module.exports = {
    createOrder,
};
