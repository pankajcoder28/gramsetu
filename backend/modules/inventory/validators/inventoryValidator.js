
const { body, param, query } = require("express-validator");

const validateAddStock = [
    body("batchNumber")
        .trim()
        .notEmpty()
        .withMessage("Batch number is required."),

    body("itemName")
        .trim()
        .notEmpty()
        .withMessage("Item name is required.")
        .isLength({ max: 150 })
        .withMessage("Item name cannot exceed 150 characters."),

    body("category")
        .isIn(["raw_material", "finished_product"])
        .withMessage("Invalid inventory category."),

    body("itemType")
        .optional({ nullable: true })
        .trim(),

    body("mfpProduct")
        .if(body("category").equals("raw_material"))
        .notEmpty()
        .withMessage("MFP product is required for raw material.")
        .bail()
        .isMongoId()
        .withMessage("Invalid MFP product ID."),

    body("grade")
        .if(body("category").equals("raw_material"))
        .notEmpty()
        .withMessage("MFP grade is required for raw material.")
        .bail()
        .isMongoId()
        .withMessage("Invalid MFP grade ID."),

    body("unit")
        .isIn([
            "kg",
            "gram",
            "quintal",
            "tonne",
            "litre",
            "ml",
            "metre",
            "piece",
            "dozen",
            "packet",
            "bundle"
        ])
        .withMessage("Invalid inventory unit."),

    body("quantityReceived")
        .isFloat({ gt: 0 })
        .withMessage("Received quantity must be greater than zero.")
        .toFloat(),

    body("reorderLevel")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Reorder level cannot be negative.")
        .toFloat(),

    body("unitCost")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Unit cost cannot be negative.")
        .toFloat(),

    body("supplierName")
        .optional({ nullable: true })
        .trim(),

    body("storageLocation")
        .optional({ nullable: true })
        .trim(),

    body("receivedAt")
        .optional()
        .isISO8601()
        .withMessage("Invalid received date.")
        .toDate(),

    body("expiryDate")
        .optional({ nullable: true })
        .isISO8601()
        .withMessage("Invalid expiry date.")
        .toDate(),

    body("notes")
        .optional({ nullable: true })
        .trim()
];

const validateConsumeStock = [
    param("batchId")
        .isMongoId()
        .withMessage("Invalid inventory batch ID."),

    body("quantity")
        .isFloat({ gt: 0 })
        .withMessage("Consumption quantity must be greater than zero.")
        .toFloat(),

    body("remarks")
        .optional({ nullable: true })
        .trim()
];

const validateAdjustStock = [
    param("batchId")
        .isMongoId()
        .withMessage("Invalid inventory batch ID."),

    body("newQuantity")
        .isFloat({ min: 0 })
        .withMessage("New quantity cannot be negative.")
        .toFloat(),

    body("remarks")
        .trim()
        .notEmpty()
        .withMessage("Adjustment reason is required.")
];

const validateBatchId = [
    param("batchId")
        .isMongoId()
        .withMessage("Invalid inventory batch ID.")
];

const validateMFPProductId = [
    param("productId")
        .isMongoId()
        .withMessage("Invalid MFP product ID.")
];

const validateInventoryQuery = [
    query("category")
        .optional()
        .isIn(["raw_material", "finished_product"])
        .withMessage("Invalid inventory category."),

    query("status")
        .optional()
        .isIn(["active", "depleted", "expired", "inactive"])
        .withMessage("Invalid inventory status."),

    query("lowStock")
        .optional()
        .isBoolean()
        .withMessage("lowStock must be true or false."),

    query("page")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Page must be a positive integer.")
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100.")
        .toInt(),

    query("search")
        .optional()
        .trim()
];

const validateMovementQuery = [
    query("movementType")
        .optional()
        .isIn([
            "stock_in",
            "stock_out",
            "consumption",
            "adjustment",
            "transfer_in",
            "transfer_out",
            "return",
            "reservation",
            "reservation_release"
        ])
        .withMessage("Invalid movement type."),

    query("inventoryBatch")
        .optional()
        .isMongoId()
        .withMessage("Invalid inventory batch ID."),

    query("startDate")
        .optional()
        .isISO8601()
        .withMessage("Invalid start date."),

    query("endDate")
        .optional()
        .isISO8601()
        .withMessage("Invalid end date."),

    query("page")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Page must be a positive integer.")
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100.")
        .toInt()
];

module.exports = {
    validateAddStock,
    validateConsumeStock,
    validateAdjustStock,
    validateBatchId,
    validateMFPProductId,
    validateInventoryQuery,
    validateMovementQuery
};
