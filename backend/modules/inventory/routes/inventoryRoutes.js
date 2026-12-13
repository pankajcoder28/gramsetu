
const express = require("express");
const router = express.Router();

const { protect } = require("../../../middleware/authMiddleware");
const authorize = require("../../../middleware/roleMiddleware");

const ROLES = require("../../../shared/constants/roles");

const inventoryController = require("../controllers/inventoryController");

const {
    validateAddStock,
    validateConsumeStock,
    validateAdjustStock,
    validateBatchId,
    validateMFPProductId,
    validateInventoryQuery,
    validateMovementQuery
} = require("../validators/inventoryValidator");

const validate = require("../../../middleware/validateMiddleware");

// All inventory routes require authentication and SHG role
router.use(protect);
router.use(authorize(ROLES.SHG));

// Inventory batches
router.get("/mfp-products", inventoryController.getMFPProducts);

router.get(
    "/mfp-products/:productId/grades",
    validateMFPProductId,
    validate,
    inventoryController.getMFPGrades
);

router.post(
    "/",
    validateAddStock,
    validate,
    inventoryController.addStock
);

router.get(
    "/",
    validateInventoryQuery,
    validate,
    inventoryController.getInventory
);

router.get(
    "/movements",
    validateMovementQuery,
    validate,
    inventoryController.getMovementHistory
);

router.get(
    "/:batchId/movements",
    validateBatchId,
    validate,
    inventoryController.getBatchMovementHistory
);

router.get(
    "/:batchId",
    validateBatchId,
    validate,
    inventoryController.getInventoryBatch
);

// Stock operations
router.post(
    "/:batchId/consume",
    validateConsumeStock,
    validate,
    inventoryController.consumeStock
);

router.patch(
    "/:batchId/adjust",
    validateAdjustStock,
    validate,
    inventoryController.adjustStock
);

module.exports = router;
