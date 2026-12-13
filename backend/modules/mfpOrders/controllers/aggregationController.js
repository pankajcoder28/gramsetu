
const mongoose = require("mongoose");

const {
    aggregateBuyerRequest,
} = require("../services/aggregationService");

const MFPBuyerRequest = require("../models/mfpBuyerRequestModel");

const AppError = require("../../../shared/utils/AppError");
const catchAsync = require("../../../shared/utils/catchAsync");

const aggregateBuyerRequestController = catchAsync(async (req, res) => {
    const { buyerRequestId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(buyerRequestId)) {
        throw new AppError("Invalid buyer request ID", 400);
    }

    const buyerRequest = await MFPBuyerRequest.findById(
        buyerRequestId
    ).select("_id");

    if (!buyerRequest) {
        throw new AppError("Buyer request not found", 404);
    }

    const order = await aggregateBuyerRequest({
        buyerRequestId,
    });

    return res.status(200).json({
        success: true,
        message: "SHG fulfilments aggregated successfully",
        data: order,
    });
});

module.exports = {
    aggregateBuyerRequestController,
};
