
const express = require("express");

const router = express.Router();

const authMiddleware = require("../../../middleware/authMiddleware");
const adminAuthMiddleware = require("../../../middleware/adminAuthMiddleware");

const dashboardController = require("../controllers/adminDashboardController");
const managementController = require("../controllers/adminManagementController");

// All routes below require authentication and admin authorization.
router.use(authMiddleware);
router.use(adminAuthMiddleware);

// Dashboard
router.get(
    "/dashboard",
    dashboardController.getDashboard
);

// User management
router.get(
    "/users",
    managementController.getAllUsers
);

router.get(
    "/users/:userId",
    managementController.getUserById
);

router.patch(
    "/users/:userId/status",
    managementController.updateUserStatus
);

module.exports = router;
