
const mongoose = require("mongoose");

const validateCreateArtisanOrder = (req, res, next) => {
    const { items, deliveryAddress, paymentTransactionId } = req.body;

    const errors = [];

    if (!Array.isArray(items) || items.length === 0) {
        errors.push("At least one product is required");
    } else {
        items.forEach((item, index) => {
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

    if (
        !paymentTransactionId ||
        !mongoose.isValidObjectId(paymentTransactionId)
    ) {
        errors.push("Valid payment transaction ID is required");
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
