
const express = require("express");
const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const shgController = require("../controllers/shgController");

// All SHG routes require authentication and SHG role
router.use(protect);
router.use(authorize(ROLES.SHG));

// Create SHG profile
router.post(
    "/profile",
    shgController.createProfile
);

// Get own SHG profile
router.get(
    "/profile/me",
    shgController.getMyProfile
);

// Update own SHG profile
router.patch(
    "/profile/me",
    shgController.updateProfile
);

// Submit or resubmit verification application
router.post(
    "/verification/submit",
    shgController.submitApplication
);

// Get own verification status
router.get(
    "/verification/me",
    shgController.getMyApplication
);

module.exports = router;
