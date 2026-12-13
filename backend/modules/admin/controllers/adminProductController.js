const catchAsync = require("../../../shared/utils/catchAsync");
const adminProductService = require("../services/adminProductService");

const getProducts = catchAsync(async (req, res) => {
    const result = await adminProductService.getProducts({
        status: req.query.status,
        page: req.query.page,
        limit: req.query.limit,
    });

    res.status(200).json({
        success: true,
        ...result,
    });
});

const reviewProduct = catchAsync(async (req, res) => {
    const product = await adminProductService.reviewProduct(
        req.params.productId,
        req.body.status,
        req.body.remarks,
        req.user._id
    );

    res.status(200).json({
        success: true,
        message: `Product ${product.approvalStatus} successfully.`,
        data: product,
    });
});

module.exports = {
    getProducts,
    reviewProduct,
};
