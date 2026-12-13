
const express = require("express");

const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const allocationController = require("../controllers/allocationController");
const shgFulfillmentController = require("../controllers/shgFulfillmentController");

router.use(protect);

// ==========================================
// ALLOCATION ROUTES
// ==========================================

// Admin: initiate allocation.
router.post(
    "/buyer-requests/allocate",
    authorize(ROLES.ADMIN),
    allocationController.initiateAllocation
);

// Admin: view allocations for a buyer request.
router.get(
    "/buyer-requests/:buyerRequestId/allocations",
    authorize(ROLES.ADMIN),
    allocationController.getBuyerRequestAllocations
);

// SHG: view allocation offers.
router.get(
    "/shg/my-allocations",
    authorize(ROLES.SHG),
    allocationController.getMySHGAllocations
);

// SHG: accept allocation.
router.patch(
    "/:allocationId/accept",
    authorize(ROLES.SHG),
    allocationController.acceptAllocation
);

// SHG: reject allocation.
router.patch(
    "/:allocationId/reject",
    authorize(ROLES.SHG),
    allocationController.rejectAllocation
);

// ==========================================
// SHG FULFILLMENT ROUTES
// ==========================================

// SHG: view own fulfilments.
router.get(
    "/shg/my-fulfillments",
    authorize(ROLES.SHG),
    shgFulfillmentController.getMyFulfillments
);

// SHG: view one fulfilment.
router.get(
    "/shg/my-fulfillments/:fulfillmentId",
    authorize(ROLES.SHG),
    shgFulfillmentController.getFulfillmentById
);

// SHG: update preparation progress.
router.patch(
    "/shg/my-fulfillments/:fulfillmentId/preparation",
    authorize(ROLES.SHG),
    shgFulfillmentController.updatePreparationStatus
);

// SHG: mark inspected fulfilment ready for pickup.
router.patch(
    "/shg/my-fulfillments/:fulfillmentId/ready-for-pickup",
    authorize(ROLES.SHG),
    shgFulfillmentController.markReadyForPickup
);

// Admin: view all fulfilments.
router.get(
    "/admin/fulfillments",
    authorize(ROLES.ADMIN),
    shgFulfillmentController.getAdminFulfillments
);

module.exports = router;
