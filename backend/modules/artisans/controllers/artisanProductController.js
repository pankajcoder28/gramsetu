
const catchAsync = require("../../../shared/utils/catchAsync");
const artisanProductService = require("../services/artisanProductService");
const AppError = require("../../../shared/utils/AppError");

// ==========================================
// CREATE PRODUCT
// ==========================================

const createProduct = catchAsync(async (req, res) => {
    if (!req.user || !req.user.id) {
        throw new AppError("Authentication required", 401);
    }

    const product = await artisanProductService.createProduct(
        req.user.id,
        req.body,
        req.files
    );

    res.status(201).json({
        success: true,
        message: "Product created successfully. Submit it for approval.",
        data: product,
    });
});

// ==========================================
// GET ALL PRODUCTS OF LOGGED-IN ARTISAN
// ==========================================

const getMyProducts = catchAsync(async (req, res) => {
    const products = await artisanProductService.getMyProducts(
        req.user.id
    );

    res.status(200).json({
        success: true,
        count: products.length,
        data: products,
    });
});

// ==========================================
// GET SINGLE PRODUCT
// ==========================================

const getProductById = catchAsync(async (req, res) => {
    const product = await artisanProductService.getProductById(
        req.user.id,
        req.params.productId
    );

    res.status(200).json({
        success: true,
        data: product,
    });
});

// ==========================================
// UPDATE PRODUCT
// ==========================================

const updateProduct = catchAsync(async (req, res) => {
    const product = await artisanProductService.updateProduct(
        req.user.id,
        req.params.productId,
        req.body,
        req.files
    );

    res.status(200).json({
        success: true,
        message: "Product updated successfully",
        data: product,
    });
});

// ==========================================
// DELETE PRODUCT
// ==========================================

const deleteProduct = catchAsync(async (req, res) => {
    await artisanProductService.deleteProduct(
        req.user.id,
        req.params.productId
    );

    res.status(200).json({
        success: true,
        message: "Product deleted successfully",
    });
});

// ==========================================
// SUBMIT PRODUCT FOR ADMIN APPROVAL
// ==========================================

const submitProduct = catchAsync(async (req, res) => {
    const product = await artisanProductService.submitProduct(
        req.user.id,
        req.params.productId
    );

    res.status(200).json({
        success: true,
        message: "Product submitted for admin approval",
        data: product,
    });
});

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    createProduct,
    getMyProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    submitProduct,
};
