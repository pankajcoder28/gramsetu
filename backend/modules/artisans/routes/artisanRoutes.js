
const express = require("express");

const router = express.Router();

const {
    protect,
} = require("../../../middleware/authMiddleware");

const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const {
    uploadArtisanDocuments,
} = require("../middleware/artisanDocumentUpload");

const artisanVerificationController = require(
    "../controllers/artisanVerificationController"
);

// All routes require authentication
router.use(protect);

// ==========================================
// ARTISAN ROUTES
// ==========================================

// Submit application / resubmit application
router.post(
    "/verification",
    authorize(ROLES.ARTISAN),
    uploadArtisanDocuments,
    artisanVerificationController.submitApplication
);

// Get own verification status
router.get(
    "/verification/me",
    authorize(ROLES.ARTISAN),
    artisanVerificationController.getMyApplication
);

// ==========================================
// ADMIN ROUTES
// ==========================================

// Get all artisan applications
router.get(
    "/verification",
    authorize(ROLES.ADMIN),
    artisanVerificationController.getAllApplications
);

// Get a specific artisan application
router.get(
    "/verification/:artisanId",
    authorize(ROLES.ADMIN),
    artisanVerificationController.getApplicationById
);

// Approve application
router.patch(
    "/verification/:artisanId/approve",
    authorize(ROLES.ADMIN),
    artisanVerificationController.approveApplication
);

// Reject application
router.patch(
    "/verification/:artisanId/reject",
    authorize(ROLES.ADMIN),
    artisanVerificationController.rejectApplication
);

// Request resubmission
router.patch(
    "/verification/:artisanId/request-resubmission",
    authorize(ROLES.ADMIN),
    artisanVerificationController.requestResubmission
);

module.exports = router;
