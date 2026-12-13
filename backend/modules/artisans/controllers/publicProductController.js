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

module.exports = {
    getProducts,
};
