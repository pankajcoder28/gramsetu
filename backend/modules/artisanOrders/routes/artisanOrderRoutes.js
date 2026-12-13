
const express = require("express");

const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const artisanOrderController = require("../controllers/artisanOrderController");
const artisanFulfillmentController = require("../controllers/artisanFulfillmentController");

const {
    validateCreateArtisanOrder,
} = require("../validators/artisanOrderValidator");

router.use(protect);

// ==========================================
// BUYER ROUTES
// ==========================================

// Create artisan orders after successful payment.
router.post(
    "/",
    authorize(ROLES.BUYER),
    validateCreateArtisanOrder,
    artisanOrderController.createOrder
);

// Get logged-in buyer's order history.
router.get(
    "/my-orders",
    authorize(ROLES.BUYER),
    artisanOrderController.getMyOrders
);

// Get individual order details.
router.get(
    "/my-orders/:orderId",
    authorize(ROLES.BUYER),
    artisanOrderController.getMyOrderById
);

// ==========================================
// ARTISAN FULFILLMENT ROUTES
// ==========================================

// Accept an order.
router.patch(
    "/:orderId/accept",
    authorize(ROLES.ARTISAN),
    artisanFulfillmentController.acceptOrder
);

// Reject an order.
router.patch(
    "/:orderId/reject",
    authorize(ROLES.ARTISAN),
    artisanFulfillmentController.rejectOrder
);

module.exports = router;
