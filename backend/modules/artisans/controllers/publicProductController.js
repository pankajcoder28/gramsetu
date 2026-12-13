const catchAsync = require("../../../shared/utils/catchAsync");
const artisanProductService = require("../services/artisanProductService");

const getProducts = catchAsync(async (req, res) => {
    const products = await artisanProductService.getApprovedProducts();

    res.status(200).json({
        success: true,
        count: products.length,
        data: products,
    });
});

const getProductById = catchAsync(async (req, res) => {
    const product = await artisanProductService.getApprovedProductById(
        req.params.productId,
    );

    res.status(200).json({
        success: true,
        data: product,
    });
});

module.exports = {
    getProducts,
    getProductById,
};
