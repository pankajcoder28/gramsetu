
const express = require("express");

const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const mfpOrderController = require("../controllers/mfpOrderController");

// All routes require authentication.
router.use(protect);

// Buyer: view their MFP orders.
router.get(
    "/my-orders",
    authorize(ROLES.BUYER),
    mfpOrderController.getMyMFPOrders
);

router.get(
    "/my-orders/by-request/:buyerRequestId",
    authorize(ROLES.BUYER),
    mfpOrderController.getMyMFPOrderByRequestId
);

// Buyer: view a specific MFP order.
router.get(
    "/my-orders/:orderId",
    authorize(ROLES.BUYER),
    mfpOrderController.getMyMFPOrderById
);

// Admin: view all MFP orders.
router.get(
    "/",
    authorize(ROLES.ADMIN),
    mfpOrderController.getAllMFPOrders
);

// Admin: view a specific MFP order.
router.get(
    "/:orderId",
    authorize(ROLES.ADMIN),
    mfpOrderController.getAdminMFPOrderById
);

module.exports = router;
