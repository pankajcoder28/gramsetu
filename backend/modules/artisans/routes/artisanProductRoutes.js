
const express = require("express");
const router = express.Router();

const {
    protect,
} = require("../../../middleware/authMiddleware");

const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const {
    uploadProductImages,
} = require("../../../middleware/uploadMiddleware");

const artisanProductController = require(
    "../controllers/artisanProductController"
);

const {
    validateCreateProduct,
    validateUpdateProduct,
    validateProductId,
} = require("../validators/artisanProductValidator");

// ==========================================
// AUTHENTICATION AND AUTHORIZATION
// ==========================================

router.use(protect);
router.use(authorize(ROLES.ARTISAN));

// ==========================================
// CREATE PRODUCT
// ==========================================

router.post(
    "/",
    uploadProductImages,
    validateCreateProduct,
    artisanProductController.createProduct
);

// ==========================================
// GET ALL ARTISAN PRODUCTS
// ==========================================

router.get(
    "/",
    artisanProductController.getMyProducts
);

// ==========================================
// GET SINGLE PRODUCT
// ==========================================

router.get(
    "/:productId",
    validateProductId,
    artisanProductController.getProductById
);

// ==========================================
// UPDATE PRODUCT
// ==========================================

router.patch(
    "/:productId",
    uploadProductImages,
    validateUpdateProduct,
    artisanProductController.updateProduct
);

// ==========================================
// DELETE PRODUCT
// ==========================================

router.delete(
    "/:productId",
    validateProductId,
    artisanProductController.deleteProduct
);

// ==========================================
// SUBMIT PRODUCT FOR ADMIN APPROVAL
// ==========================================

router.patch(
    "/:productId/submit",
    validateProductId,
    artisanProductController.submitProduct
);

module.exports = router;
