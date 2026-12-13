
const express = require("express");

const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const aggregationController = require(
    "../controllers/aggregationController"
);

// All routes require authentication.
router.use(protect);

// Admin: consolidate accepted SHG fulfilments into one buyer order.
router.post(
    "/buyer-requests/:buyerRequestId/aggregate",
    authorize(ROLES.ADMIN),
    aggregationController.aggregateBuyerRequestController
);

module.exports = router;
