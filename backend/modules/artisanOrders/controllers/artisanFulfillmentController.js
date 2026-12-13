
const orderAcceptanceService = require("../services/orderAcceptanceService");
const catchAsync = require("../../../shared/utils/catchAsync");

const acceptOrder = catchAsync(async (req, res) => {
    const order = await orderAcceptanceService.acceptOrder({
        userId: req.user._id,
        orderId: req.params.orderId,
    });

    return res.status(200).json({
        success: true,
        message: "Order accepted successfully",
        data: {
            order,
        },
    });
});

const rejectOrder = catchAsync(async (req, res) => {
    const order = await orderAcceptanceService.rejectOrder({
        userId: req.user._id,
        orderId: req.params.orderId,
        rejectionReason: req.body.rejectionReason,
    });

    return res.status(200).json({
        success: true,
        message: "Order rejected successfully",
        data: {
            order,
        },
    });
});

module.exports = {
    acceptOrder,
    rejectOrder,
};
