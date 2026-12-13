
const express = require("express");

const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const mfpBuyerRequestController = require(
    "../controllers/mfpBuyerRequestController"
);

// All routes require authentication.
router.use(protect);

// ==========================================
// BUYER ROUTES
// ==========================================

router.get(
    "/catalog/products",
    authorize(ROLES.BUYER),
    mfpBuyerRequestController.getMFPOrderCatalog
);

router.get(
    "/catalog/products/:productId/grades",
    authorize(ROLES.BUYER),
    mfpBuyerRequestController.getMFPOrderGrades
);

// Submit a new MFP bulk purchase request.
router.post(
    "/",
    authorize(ROLES.BUYER),
    mfpBuyerRequestController.createMFPBuyerRequest
);

// Admin: view buyer-submitted bulk order requests.
router.get(
    "/admin",
    authorize(ROLES.ADMIN),
    mfpBuyerRequestController.getAllMFPBuyerRequests
);

// View all requests submitted by the buyer.
router.get(
    "/my-requests",
    authorize(ROLES.BUYER),
    mfpBuyerRequestController.getMyMFPBuyerRequests
);

// View one specific buyer request.
router.get(
    "/my-requests/:requestId",
    authorize(ROLES.BUYER),
    mfpBuyerRequestController.getMyMFPBuyerRequestById
);

module.exports = router;
