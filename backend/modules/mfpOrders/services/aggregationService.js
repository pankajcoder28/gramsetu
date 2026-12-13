
const mongoose = require("mongoose");

const AppError = require("../../../shared/utils/AppError");

const {
    confirmMFPBuyerOrder,
} = require("./orderConfirmationService");

const aggregateBuyerRequest = async ({ buyerRequestId }) => {
    if (!mongoose.Types.ObjectId.isValid(buyerRequestId)) {
        throw new AppError("Invalid buyer request ID", 400);
    }

    return confirmMFPBuyerOrder({
        buyerRequestId,
    });
};

module.exports = {
    aggregateBuyerRequest,
};
