
const Warehouse = require("../models/warehouseModel");
const AppError = require("../../../shared/utils/AppError");
const locationService = require("../../../shared/services/locationService");

const NEARBY_WAREHOUSE_RADIUS_METERS = 20_000;

const PROFILE_FIELDS = [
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

const getAllowedFields = (data) => {
    const filteredData = {};

    PROFILE_FIELDS.forEach((field) => {
        if (data[field] !== undefined) {
            filteredData[field] = data[field];
        }
    });

    return filteredData;
};

const validateCapacity = (data, existingWarehouse = null) => {
    const totalCapacity =
        data.totalCapacity ?? existingWarehouse?.totalCapacity;

    const availableCapacity =
        data.availableCapacity ?? existingWarehouse?.availableCapacity;

    if (
        totalCapacity !== undefined &&
        availableCapacity !== undefined &&
        availableCapacity > totalCapacity
    ) {
        throw new AppError(
            "Available capacity cannot exceed total warehouse capacity.",
            400
        );
    }
};

class WarehouseRegistrationService {
    async getNearbyWarehouses(longitudeValue, latitudeValue) {
        if (
            typeof longitudeValue !== "string" ||
            !longitudeValue.trim() ||
            typeof latitudeValue !== "string" ||
            !latitudeValue.trim()
        ) {
            throw new AppError("Valid longitude and latitude are required.", 400);
        }

        const longitude = Number(longitudeValue);
        const latitude = Number(latitudeValue);
        if (!locationService.validateCoordinates(longitude, latitude)) {
            throw new AppError("Invalid search coordinates.", 400);
        }

        const warehouses = await Warehouse.find({
            verificationStatus: "approved",
            location: {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [longitude, latitude],
                    },
                    $maxDistance: NEARBY_WAREHOUSE_RADIUS_METERS,
                },
            },
        })
            .select(
                "warehouseName warehouseType address village block district state pincode formattedAddress location totalCapacity availableCapacity capacityUnit",
            )
            .limit(100)
            .lean();

        return warehouses.map((warehouse) => {
            const [warehouseLongitude, warehouseLatitude] =
                warehouse.location.coordinates;

            return {
                ...warehouse,
                distanceKm: Number(
                    locationService
                        .calculateDistanceKm(
                            latitude,
                            longitude,
                            warehouseLatitude,
                            warehouseLongitude,
                        )
                        .toFixed(1),
                ),
            };
        });
    }

    async createProfile(userId, data, userName) {
        const existingWarehouse = await Warehouse.findOne({ user: userId });

        if (existingWarehouse) {
            throw new AppError(
                "Warehouse profile already exists for this account.",
                409
            );
        }

        const profileData = getAllowedFields(data);

        if (!profileData.ownerName) {
            profileData.ownerName = userName;
        }

        validateCapacity(profileData);

        const warehouse = await Warehouse.create({
            ...profileData,
            user: userId,
            verificationStatus: "not_submitted",
        });

        return warehouse;
    }

    async getMyProfile(userId) {
        const warehouse = await Warehouse.findOne({ user: userId });

        if (!warehouse) {
            throw new AppError("Warehouse profile not found.", 404);
        }

        return warehouse;
    }

    async updateProfile(userId, data) {
        const warehouse = await Warehouse.findOne({ user: userId });

        if (!warehouse) {
            throw new AppError("Warehouse profile not found.", 404);
        }

        if (
            !["not_submitted", "resubmission_required"].includes(
                warehouse.verificationStatus
            )
        ) {
            throw new AppError(
                "Profile cannot be edited after submission. Wait for admin review or a resubmission request.",
                403
            );
        }

        const updateData = getAllowedFields(data);

        validateCapacity(updateData, warehouse);

        Object.assign(warehouse, updateData);

        await warehouse.save();

        return warehouse;
    }

    async submitApplication(userId) {
        const warehouse = await Warehouse.findOne({ user: userId });

        if (!warehouse) {
            throw new AppError("Create your warehouse profile first.", 404);
        }

        if (
            !["not_submitted", "resubmission_required"].includes(
                warehouse.verificationStatus
            )
        ) {
            throw new AppError(
                "Your application has already been submitted or reviewed.",
                400
            );
        }

        validateCapacity({}, warehouse);

        warehouse.verificationStatus = "pending";
        warehouse.latestAdminRemarks = "";
        warehouse.reviewedBy = null;
        warehouse.reviewedAt = null;

        warehouse.applicationHistory.push({
            status: "pending",
            remarks: "Application submitted by warehouse owner.",
            date: new Date(),
        });

        await warehouse.save();

        return warehouse;
    }
}

module.exports = new WarehouseRegistrationService();
