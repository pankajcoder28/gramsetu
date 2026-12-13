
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

router.post(
    "/",
    authorize(ROLES.BUYER),
    validateCreateArtisanOrder,
    artisanOrderController.createOrder
);

// ==========================================
// ARTISAN FULFILLMENT ROUTES
// ==========================================

router.patch(
    "/:orderId/accept",
    authorize(ROLES.ARTISAN),
    artisanFulfillmentController.acceptOrder
);

router.patch(
    "/:orderId/reject",
    authorize(ROLES.ARTISAN),
    artisanFulfillmentController.rejectOrder
);

module.exports = router;
