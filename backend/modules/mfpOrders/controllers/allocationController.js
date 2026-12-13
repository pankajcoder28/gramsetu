
const mongoose = require("mongoose");

const MFPOrderAllocation = require("../models/mfpOrderAllocationModel");
const MFPBuyerRequest = require("../models/mfpBuyerRequestModel");

const {
    createAllocationsForBuyerRequest,
} = require("../services/allocationService");

const {
    acceptSHGAllocation,
    rejectSHGAllocation,
} = require("../services/shgAcceptanceService");

const AppError = require("../../../shared/utils/AppError");
const catchAsync = require("../../../shared/utils/catchAsync");

const initiateAllocation = catchAsync(async (req, res) => {
    const { buyerRequestId } = req.body;

    const result = await createAllocationsForBuyerRequest({
        buyerRequestId,
        performedBy: req.user._id,
    });

    return res.status(200).json({
        success: true,
        message: "SHG allocation process completed",
        data: result,
    });
});

const getBuyerRequestAllocations = catchAsync(async (req, res) => {
    const { buyerRequestId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(buyerRequestId)) {
        throw new AppError("Invalid buyer request ID", 400);
    }

    const buyerRequest = await MFPBuyerRequest.findById(
        buyerRequestId
    ).lean();

    if (!buyerRequest) {
        throw new AppError("Buyer request not found", 404);
    }

    const allocations = await MFPOrderAllocation.find({
        buyerRequest: buyerRequestId,
    })
        .populate("shg", "name groupName verificationStatus")
        .populate("mfpProduct", "name code")
        .populate("grade", "name code")
        .sort({ createdAt: 1 })
        .lean();

    return res.status(200).json({
        success: true,
        data: {
            buyerRequest,
            allocations,
        },
    });
});

const getMySHGAllocations = catchAsync(async (req, res) => {
    const shg = await mongoose.model("SHG").findOne({
        user: req.user._id,
    }).select("_id").lean();

    if (!shg) {
        throw new AppError("SHG profile not found", 404);
    }

    const allocations = await MFPOrderAllocation.find({
        shg: shg._id,
    })
        .populate("buyerRequest", "requestNumber requestedQuantity quantityUnit deliveryLocation status")
        .populate("mfpProduct", "name code")
        .populate("grade", "name code")
        .sort({ createdAt: -1 })
        .lean();

    return res.status(200).json({
        success: true,
        data: allocations,
    });
});

const acceptAllocation = catchAsync(async (req, res) => {
    const { allocationId } = req.params;

    const shg = await mongoose.model("SHG").findOne({
        user: req.user._id,
    }).select("_id").lean();

    if (!shg) {
        throw new AppError("SHG profile not found", 404);
    }

    const result = await acceptSHGAllocation({
        allocationId,
        shgId: shg._id,
        acceptedQuantity: req.body.acceptedQuantity,
        performedBy: req.user._id,
    });

    return res.status(200).json({
        success: true,
        message: "Allocation accepted successfully",
        data: result,
    });
});

const rejectAllocation = catchAsync(async (req, res) => {
    const { allocationId } = req.params;

    const shg = await mongoose.model("SHG").findOne({
        user: req.user._id,
    }).select("_id").lean();

    if (!shg) {
        throw new AppError("SHG profile not found", 404);
    }

    const result = await rejectSHGAllocation({
        allocationId,
        shgId: shg._id,
        rejectionReason: req.body.rejectionReason,
        performedBy: req.user._id,
    });

    return res.status(200).json({
        success: true,
        message: "Allocation rejected successfully",
        data: result,
    });
});

module.exports = {
    initiateAllocation,
    getBuyerRequestAllocations,
    getMySHGAllocations,
    acceptAllocation,
    rejectAllocation,
};
