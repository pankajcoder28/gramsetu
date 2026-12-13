
const SHG = require("../../shgs/models/shgModel");
const InventoryBatch = require("../../inventory/models/inventoryBatchModel");
const MFPOrderAllocation = require("../models/mfpOrderAllocationModel");

const {
    convertToKg,
} = require("../../inventory/services/inventoryReservationService");

const AppError = require("../../../shared/utils/AppError");

const calculateDistanceKm = (pointA, pointB) => {
    if (
        !pointA ||
        !pointB ||
        !Array.isArray(pointA.coordinates) ||
        !Array.isArray(pointB.coordinates) ||
        pointA.coordinates.length !== 2 ||
        pointB.coordinates.length !== 2
    ) {
        return null;
    }

    const [longitude1, latitude1] = pointA.coordinates;
    const [longitude2, latitude2] = pointB.coordinates;

    const toRadians = (degrees) => (degrees * Math.PI) / 180;

    const earthRadiusKm = 6371;

    const latitudeDifference = toRadians(latitude2 - latitude1);
    const longitudeDifference = toRadians(longitude2 - longitude1);

    const haversine =
        Math.sin(latitudeDifference / 2) ** 2 +
        Math.cos(toRadians(latitude1)) *
            Math.cos(toRadians(latitude2)) *
            Math.sin(longitudeDifference / 2) ** 2;

    return (
        earthRadiusKm *
        2 *
        Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
    );
};

const getSHGAvailableInventory = async ({
    shgId,
    mfpProductId,
    gradeId,
    session,
}) => {
    const batches = await InventoryBatch.find({
        shg: shgId,
        mfpProduct: mfpProductId,
        grade: gradeId,
        category: "raw_material",
        status: "active",
        $expr: {
            $gt: [
                {
                    $subtract: [
                        "$quantityAvailable",
                        "$quantityReserved",
                    ],
                },
                0,
            ],
        },
        $or: [
            { expiryDate: null },
            { expiryDate: { $exists: false } },
            { expiryDate: { $gt: new Date() } },
        ],
    })
        .session(session || null)
        .lean();

    return batches.reduce((total, batch) => {
        const freeQuantity =
            Number(batch.quantityAvailable || 0) -
            Number(batch.quantityReserved || 0);

        if (freeQuantity <= 0) {
            return total;
        }

        return total + convertToKg(freeQuantity, batch.unit);
    }, 0);
};

const getSHGActiveWorkload = async ({
    shgId,
    session,
}) => {
    const activeAllocations = await MFPOrderAllocation.find({
        shg: shgId,
        status: {
            $in: [
                "offered",
                "accepted",
                "partially_accepted",
            ],
        },
    })
        .session(session || null)
        .lean();

    return activeAllocations.reduce((total, allocation) => {
        return (
            total +
            convertToKg(
                allocation.allocatedQuantity,
                allocation.quantityUnit
            )
        );
    }, 0);
};

const findMatchingSHGs = async ({
    mfpProductId,
    gradeId,
    deliveryLocation,
    session,
    limit = 20,
}) => {
    if (!mfpProductId || !gradeId) {
        throw new AppError(
            "MFP product and grade are required for SHG matching",
            400
        );
    }

    if (
        !deliveryLocation ||
        deliveryLocation.type !== "Point" ||
        !Array.isArray(deliveryLocation.coordinates) ||
        deliveryLocation.coordinates.length !== 2
    ) {
        throw new AppError(
            "A valid GeoJSON delivery location is required",
            400
        );
    }

    const safeLimit = Math.min(
        Math.max(Number(limit) || 20, 1),
        100
    );

    const shgs = await SHG.find({
        verificationStatus: "approved",
        isActive: true,
        "location.type": "Point",
        "location.coordinates.0": { $exists: true },
        "location.coordinates.1": { $exists: true },
    })
        .session(session || null)
        .lean();

    const matchingSHGs = [];

    for (const shg of shgs) {
        const availableStockKg = await getSHGAvailableInventory({
            shgId: shg._id,
            mfpProductId,
            gradeId,
            session,
        });

        if (availableStockKg <= 0) {
            continue;
        }

        const distanceKm = calculateDistanceKm(
            shg.location,
            deliveryLocation
        );

        if (distanceKm === null) {
            continue;
        }

        const activeWorkloadKg = await getSHGActiveWorkload({
            shgId: shg._id,
            session,
        });

        matchingSHGs.push({
            shg: {
                _id: shg._id,
                name: shg.name,
                groupName: shg.groupName,
                location: shg.location,
            },
            availableStockKg,
            activeWorkloadKg,
            distanceKm,
        });
    }

    matchingSHGs.sort((a, b) => {
        if (a.distanceKm !== b.distanceKm) {
            return a.distanceKm - b.distanceKm;
        }

        if (a.activeWorkloadKg !== b.activeWorkloadKg) {
            return a.activeWorkloadKg - b.activeWorkloadKg;
        }

        return b.availableStockKg - a.availableStockKg;
    });

    return matchingSHGs.slice(0, safeLimit);
};

module.exports = {
    calculateDistanceKm,
    getSHGAvailableInventory,
    getSHGActiveWorkload,
    findMatchingSHGs,
};
