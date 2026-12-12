
const AppError = require("../../../shared/utils/AppError");

const ALLOWED_FIELDS = [
    "ownerName",
    "warehouseName",
    "warehouseType",
    "propertyOwnership",
    "address",
    "village",
    "gramPanchayat",
    "block",
    "district",
    "state",
    "pincode",
    "location",
    "formattedAddress",
    "locationSource",
    "totalCapacity",
    "availableCapacity",
    "capacityUnit",
];

const REQUIRED_FIELDS = [
    "warehouseName",
    "warehouseType",
    "propertyOwnership",
    "address",
    "village",
    "block",
    "district",
    "pincode",
    "location",
    "totalCapacity",
    "availableCapacity",
];

const isValidCoordinatePair = (coordinates) => {
    if (!Array.isArray(coordinates) || coordinates.length !== 2) {
        return false;
    }

    const [longitude, latitude] = coordinates;

    return (
        typeof longitude === "number" &&
        typeof latitude === "number" &&
        Number.isFinite(longitude) &&
        Number.isFinite(latitude) &&
        longitude >= -180 &&
        longitude <= 180 &&
        latitude >= -90 &&
        latitude <= 90
    );
};

const validateWarehouse = (isUpdate = false) => {
    return (req, res, next) => {
        try {
            const data = req.body;

            if (!data || typeof data !== "object" || Array.isArray(data)) {
                throw new AppError("Request body must be a JSON object.", 400);
            }

            const unknownFields = Object.keys(data).filter(
                (field) => !ALLOWED_FIELDS.includes(field)
            );

            if (unknownFields.length > 0) {
                throw new AppError(
                    `Unknown fields: ${unknownFields.join(", ")}`,
                    400
                );
            }

            if (!isUpdate) {
                const missingFields = REQUIRED_FIELDS.filter(
                    (field) =>
                        data[field] === undefined ||
                        data[field] === null ||
                        data[field] === ""
                );

                if (missingFields.length > 0) {
                    throw new AppError(
                        `Missing required fields: ${missingFields.join(", ")}`,
                        400
                    );
                }
            } else if (Object.keys(data).length === 0) {
                throw new AppError(
                    "Provide at least one field to update.",
                    400
                );
            }

            const stringFields = [
                "ownerName",
                "warehouseName",
                "address",
                "village",
                "gramPanchayat",
                "block",
                "district",
                "state",
                "pincode",
                "formattedAddress",
            ];

            for (const field of stringFields) {
                if (
                    data[field] !== undefined &&
                    (typeof data[field] !== "string" ||
                        !data[field].trim())
                ) {
                    throw new AppError(
                        `${field} must be a non-empty string.`,
                        400
                    );
                }
            }

            const enumFields = {
                warehouseType: [
                    "general",
                    "dry_storage",
                    "cold_storage",
                    "other",
                ],
                propertyOwnership: ["owned", "leased"],
                locationSource: ["gps", "map_pin", "manual"],
                capacityUnit: ["kg", "quintal", "tonne"],
            };

            for (const [field, allowedValues] of Object.entries(enumFields)) {
                if (
                    data[field] !== undefined &&
                    !allowedValues.includes(data[field])
                ) {
                    throw new AppError(
                        `Invalid ${field}. Allowed values: ${allowedValues.join(", ")}`,
                        400
                    );
                }
            }

            if (
                data.pincode !== undefined &&
                !/^[0-9]{6}$/.test(data.pincode)
            ) {
                throw new AppError("PIN code must contain 6 digits.", 400);
            }

            for (const field of ["totalCapacity", "availableCapacity"]) {
                if (data[field] !== undefined) {
                    if (
                        typeof data[field] !== "number" ||
                        !Number.isFinite(data[field]) ||
                        data[field] < 0
                    ) {
                        throw new AppError(
                            `${field} must be a non-negative number.`,
                            400
                        );
                    }
                }
            }

            if (
                data.totalCapacity !== undefined &&
                data.availableCapacity !== undefined &&
                data.availableCapacity > data.totalCapacity
            ) {
                throw new AppError(
                    "Available capacity cannot exceed total capacity.",
                    400
                );
            }

            if (data.location !== undefined) {
                if (
                    !data.location ||
                    typeof data.location !== "object" ||
                    Array.isArray(data.location) ||
                    data.location.type !== "Point" ||
                    !isValidCoordinatePair(data.location.coordinates)
                ) {
                    throw new AppError(
                        "Location must contain type 'Point' and valid [longitude, latitude] coordinates.",
                        400
                    );
                }
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};

exports.validateCreateWarehouse = validateWarehouse(false);
exports.validateUpdateWarehouse = validateWarehouse(true);
