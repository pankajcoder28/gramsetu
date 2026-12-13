
const express = require("express");
const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const adminAuthMiddleware = require("../../../middleware/adminAuthMiddleware");

const dashboardController = require("../controllers/adminDashboardController");
const managementController = require("../controllers/adminManagementController");
const productController = require("../controllers/adminProductController");
const shgVerificationController = require(
    "../../shgs/controllers/shgVerificationController"
);

// Authentication
router.use(protect);

// Admin authorization
router.use(adminAuthMiddleware);

// Dashboard
router.get("/dashboard", dashboardController.getDashboard);

// User management
router.get("/users", managementController.getAllUsers);

router.get("/users/:userId", managementController.getUserById);

router.patch(
    "/users/:userId/status",
    managementController.updateUserStatus
);

// SHG application review
router.get(
    "/shgs/verification",
    shgVerificationController.getAllApplications
);

router.patch(
    "/shgs/:shgId/review",
    shgVerificationController.reviewApplication
);

// Artisan product approval
router.get("/products", productController.getProducts);

router.patch(
    "/products/:productId/review",
    productController.reviewProduct
);

module.exports = router;
