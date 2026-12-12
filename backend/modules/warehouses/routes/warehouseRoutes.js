
const express = require("express");

const { protect } = require("../../../middleware/authMiddleware");
const authorize = require("../../../middleware/roleMiddleware");
const ROLES = require("../../../shared/constants/roles");

const warehouseController = require("../controllers/warehouseController");

const {
    validateCreateWarehouse,
    validateUpdateWarehouse,
} = require("../validators/warehouseValidator");

const router = express.Router();

// All warehouse routes require authentication.
router.use(protect);

// Only warehouse owners can access these routes.
router.use(authorize(ROLES.WAREHOUSE_OWNER));

// Create warehouse profile.
router.post(
    "/profile",
    validateCreateWarehouse,
    warehouseController.createProfile
);

// Get own warehouse profile.
router.get(
    "/profile/me",
    warehouseController.getMyProfile
);

// Update own warehouse profile.
router.patch(
    "/profile/me",
    validateUpdateWarehouse,
    warehouseController.updateProfile
);

// Submit warehouse verification application.
router.post(
    "/verification/submit",
    warehouseController.submitApplication
);

// Get own verification status.
router.get(
    "/verification/me",
    warehouseController.getMyApplication
);

module.exports = router;
