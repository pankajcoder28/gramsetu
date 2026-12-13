
const mongoose = require("mongoose");

const validateCreateArtisanOrder = (req, res, next) => {
    const body =
        req.body && typeof req.body === "object" && !Array.isArray(req.body)
            ? req.body
            : {};
    const { items, deliveryAddress, paymentMethod = "cod" } = body;

    const errors = [];

    if (!Array.isArray(items) || items.length === 0) {
        errors.push("At least one product is required");
    } else if (items.length > 50) {
        errors.push("No more than 50 products can be ordered at once");
    } else {
        items.forEach((item, index) => {
            if (!item || typeof item !== "object" || Array.isArray(item)) {
                errors.push(`Product at item ${index + 1} is invalid`);
                return;
            }

            if (
                !item.productId ||
                !mongoose.isValidObjectId(item.productId)
            ) {
                errors.push(
                    `Product ID at item ${index + 1} is invalid`
                );
            }

            if (
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            ) {
                errors.push(
                    `Quantity at item ${index + 1} must be a positive integer`
                );
            }
        });
    }

    if (paymentMethod !== "cod") {
        errors.push("Cash on delivery is the only available payment method");
    }

    if (
        !deliveryAddress ||
        typeof deliveryAddress !== "object" ||
        Array.isArray(deliveryAddress)
    ) {
        errors.push("Delivery address is required");
    } else {
        const requiredFields = [
            "recipientName",
            "phone",
            "addressLine1",
            "city",
            "state",
            "pincode",
        ];

        requiredFields.forEach((field) => {
            if (
                typeof deliveryAddress[field] !== "string" ||
                !deliveryAddress[field].trim()
            ) {
                errors.push(
                    `Delivery address ${field} is required`
                );
            }
        });
    }

    if (errors.length > 0) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors,
        });
    }

    next();
};

module.exports = {
    validateCreateArtisanOrder,
};
