
const express = require("express");
const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const adminAuthMiddleware = require("../../../middleware/adminAuthMiddleware");

const dashboardController = require("../controllers/adminDashboardController");
const managementController = require("../controllers/adminManagementController");

// Authentication
router.use(protect);

// Admin authorization
router.use(adminAuthMiddleware);

// Dashboard
router.get("/dashboard", dashboardController.getDashboard);

// User management
router.get("/users", managementController.getAllUsers);

router.get("/users/:userId", managementController.getUserById);

router.patch(
    "/users/:userId/status",
    managementController.updateUserStatus
);

module.exports = router;
