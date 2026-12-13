
const {
    getMFPOrderProducts,
    getMFPOrderProductGrades,
    createBuyerRequest,
    getBuyerRequests,
    getAllBuyerRequests,
    getBuyerRequestById,
} = require("../services/buyerRequestService");

const {
    createAllocationsForBuyerRequest,
} = require("../services/allocationService");

const catchAsync = require("../../../shared/utils/catchAsync");

const createMFPBuyerRequest = catchAsync(async (req, res) => {
    const buyerId = req.user._id;

    const request = await createBuyerRequest({
        buyerId,
        mfpProductId: req.body.mfpProductId,
        gradeId: req.body.gradeId,
        requestedQuantity: req.body.requestedQuantity,
        quantityUnit: req.body.quantityUnit,
        deliveryLocation: req.body.deliveryLocation,
        notes: req.body.notes,
    });

    let allocationResult;

    try {
        allocationResult = await createAllocationsForBuyerRequest({
            buyerRequestId: request._id,
            performedBy: buyerId,
        });
    } catch (error) {
        // Preserve the buyer request even if allocation fails.
        console.error(
            "MFP allocation initiation failed:",
            error.message
        );
    }

    return res.status(201).json({
        success: true,
        message: allocationResult
            ? "MFP buyer request created and SHG allocation initiated"
            : "MFP buyer request created; SHG allocation is pending",
        data: {
            request,
            allocation: allocationResult || null,
        },
    });
});

const getMFPOrderCatalog = catchAsync(async (req, res) => {
    const products = await getMFPOrderProducts();

    return res.status(200).json({
        success: true,
        data: products,
    });
});

const getMFPOrderGrades = catchAsync(async (req, res) => {
    const grades = await getMFPOrderProductGrades(req.params.productId);

    return res.status(200).json({
        success: true,
        data: grades,
    });
});

const getMyMFPBuyerRequests = catchAsync(async (req, res) => {
    const result = await getBuyerRequests({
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

const getAllMFPBuyerRequests = catchAsync(async (req, res) => {
    const result = await getAllBuyerRequests({
        page: req.query.page,
        limit: req.query.limit,
        status: req.query.status,
    });

    return res.status(200).json({
        success: true,
        data: result,
    });
});

const getMyMFPBuyerRequestById = catchAsync(async (req, res) => {
    const request = await getBuyerRequestById({
        buyerRequestId: req.params.requestId,
        buyerId: req.user._id,
    });

    return res.status(200).json({
        success: true,
        data: request,
    });
});

module.exports = {
    createMFPBuyerRequest,
    getMFPOrderCatalog,
    getMFPOrderGrades,
    getMyMFPBuyerRequests,
    getAllMFPBuyerRequests,
    getMyMFPBuyerRequestById,
};
