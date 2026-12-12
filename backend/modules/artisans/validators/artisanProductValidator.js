
const { body, param, validationResult } = require("express-validator");

const AppError = require("../../../shared/utils/AppError");

// ==========================================
// COMMON VALIDATION HANDLER
// ==========================================

const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return next(
            new AppError(
                errors.array()
                    .map((error) => error.msg)
                    .join(", "),
                400
            )
        );
    }

    next();
};

// ==========================================
// PRODUCT ID VALIDATION
// ==========================================

const validateProductId = [
    param("productId")
        .isMongoId()
        .withMessage("Invalid product ID"),

    handleValidationErrors,
];

// ==========================================
// CREATE PRODUCT VALIDATION
// ==========================================

const validateCreateProduct = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Product name is required")
        .isLength({ max: 150 })
        .withMessage("Product name cannot exceed 150 characters"),

    body("description")
        .trim()
        .notEmpty()
        .withMessage("Product description is required")
        .isLength({ max: 2000 })
        .withMessage("Description cannot exceed 2000 characters"),

    body("category")
        .trim()
        .notEmpty()
        .withMessage("Product category is required"),

    body("price")
        .isFloat({ min: 1 })
        .withMessage("Price must be at least 1")
        .custom((value) => {
            return Math.round(Number(value) * 100) === Number(value) * 100;
        })
        .withMessage("Price can have a maximum of 2 decimal places"),

    body("availableQuantity")
        .isInt({ min: 0 })
        .withMessage("Available quantity must be a non-negative whole number"),

    body("makingDurationDays")
        .isInt({ min: 1 })
        .withMessage("Making duration must be at least 1 day"),

    body("materials")
        .optional()
        .custom((value) => {
            let materials = value;

            if (typeof value === "string") {
                try {
                    materials = JSON.parse(value);
                } catch {
                    throw new Error("Materials must be valid JSON");
                }
            }

            if (!Array.isArray(materials)) {
                throw new Error("Materials must be an array");
            }

            if (!materials.every(
                (item) => typeof item === "string" && item.trim().length > 0
            )) {
                throw new Error("Each material must be a non-empty string");
            }

            return true;
        }),

    body("dimensions")
        .optional()
        .custom((value) => {
            let dimensions = value;

            if (typeof value === "string") {
                try {
                    dimensions = JSON.parse(value);
                } catch {
                    throw new Error("Dimensions must be valid JSON");
                }
            }

            if (
                !dimensions ||
                typeof dimensions !== "object" ||
                Array.isArray(dimensions)
            ) {
                throw new Error("Dimensions must be an object");
            }

            for (const field of ["length", "width", "height"]) {
                if (
                    dimensions[field] !== undefined &&
                    dimensions[field] !== null &&
                    (!Number.isFinite(Number(dimensions[field])) ||
                        Number(dimensions[field]) < 0)
                ) {
                    throw new Error(`${field} must be a non-negative number`);
                }
            }

            if (
                dimensions.unit !== undefined &&
                !["cm", "inch"].includes(dimensions.unit)
            ) {
                throw new Error("Dimension unit must be cm or inch");
            }

            return true;
        }),

    body("weight")
        .optional()
        .custom((value) => {
            let weight = value;

            if (typeof value === "string") {
                try {
                    weight = JSON.parse(value);
                } catch {
                    throw new Error("Weight must be valid JSON");
                }
            }

            if (
                !weight ||
                typeof weight !== "object" ||
                Array.isArray(weight)
            ) {
                throw new Error("Weight must be an object");
            }

            if (
                weight.value !== undefined &&
                weight.value !== null &&
                (!Number.isFinite(Number(weight.value)) ||
                    Number(weight.value) < 0)
            ) {
                throw new Error("Weight value must be non-negative");
            }

            if (
                weight.unit !== undefined &&
                !["g", "kg"].includes(weight.unit)
            ) {
                throw new Error("Weight unit must be g or kg");
            }

            return true;
        }),

    handleValidationErrors,
];

// ==========================================
// UPDATE PRODUCT VALIDATION
// ==========================================

const validateUpdateProduct = [
    ...validateProductId.slice(0, 0),

    param("productId")
        .isMongoId()
        .withMessage("Invalid product ID"),

    body("name")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Product name cannot be empty")
        .isLength({ max: 150 })
        .withMessage("Product name cannot exceed 150 characters"),

    body("description")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Description cannot be empty")
        .isLength({ max: 2000 })
        .withMessage("Description cannot exceed 2000 characters"),

    body("category")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Category cannot be empty"),

    body("price")
        .optional()
        .isFloat({ min: 1 })
        .withMessage("Price must be at least 1")
        .custom((value) => {
            return Math.round(Number(value) * 100) === Number(value) * 100;
        })
        .withMessage("Price can have a maximum of 2 decimal places"),

    body("availableQuantity")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Available quantity must be a non-negative whole number"),

    body("makingDurationDays")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Making duration must be at least 1 day"),

    body("materials")
        .optional()
        .custom((value) => {
            let materials = value;

            if (typeof value === "string") {
                try {
                    materials = JSON.parse(value);
                } catch {
                    throw new Error("Materials must be valid JSON");
                }
            }

            if (!Array.isArray(materials)) {
                throw new Error("Materials must be an array");
            }

            if (!materials.every(
                (item) => typeof item === "string" && item.trim().length > 0
            )) {
                throw new Error("Each material must be a non-empty string");
            }

            return true;
        }),

    body("dimensions")
        .optional()
        .custom((value) => {
            let dimensions = value;

            if (typeof value === "string") {
                try {
                    dimensions = JSON.parse(value);
                } catch {
                    throw new Error("Dimensions must be valid JSON");
                }
            }

            if (
                !dimensions ||
                typeof dimensions !== "object" ||
                Array.isArray(dimensions)
            ) {
                throw new Error("Dimensions must be an object");
            }

            for (const field of ["length", "width", "height"]) {
                if (
                    dimensions[field] !== undefined &&
                    dimensions[field] !== null &&
                    (!Number.isFinite(Number(dimensions[field])) ||
                        Number(dimensions[field]) < 0)
                ) {
                    throw new Error(`${field} must be a non-negative number`);
                }
            }

            if (
                dimensions.unit !== undefined &&
                !["cm", "inch"].includes(dimensions.unit)
            ) {
                throw new Error("Dimension unit must be cm or inch");
            }

            return true;
        }),

    body("weight")
        .optional()
        .custom((value) => {
            let weight = value;

            if (typeof value === "string") {
                try {
                    weight = JSON.parse(value);
                } catch {
                    throw new Error("Weight must be valid JSON");
                }
            }

            if (
                !weight ||
                typeof weight !== "object" ||
                Array.isArray(weight)
            ) {
                throw new Error("Weight must be an object");
            }

            if (
                weight.value !== undefined &&
                weight.value !== null &&
                (!Number.isFinite(Number(weight.value)) ||
                    Number(weight.value) < 0)
            ) {
                throw new Error("Weight value must be non-negative");
            }

            if (
                weight.unit !== undefined &&
                !["g", "kg"].includes(weight.unit)
            ) {
                throw new Error("Weight unit must be g or kg");
            }

            return true;
        }),

    handleValidationErrors,
];

module.exports = {
    validateCreateProduct,
    validateUpdateProduct,
    validateProductId,
};
