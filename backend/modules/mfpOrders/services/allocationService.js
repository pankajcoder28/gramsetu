
const mongoose = require("mongoose");
const crypto = require("crypto");

const MFPBuyerRequest = require("../models/mfpBuyerRequestModel");
const MFPOrderAllocation = require("../models/mfpOrderAllocationModel");

const SHG = require("../../shgs/models/shgModel");
const InventoryBatch = require("../../inventory/models/inventoryBatchModel");

const {
    reserveInventoryForAllocation,
    convertToKg,
    convertFromKg,
} = require("../../inventory/services/inventoryReservationService");

const AppError = require("../../../shared/utils/AppError");

const ACCEPTANCE_WINDOW_HOURS = 72;
const MAX_PRIMARY_SHGS = 10;

const generateAllocationNumber = () => {
    return `ALLOC-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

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

    const [lon1, lat1] = pointA.coordinates;
    const [lon2, lat2] = pointB.coordinates;

    const toRadians = (value) => (value * Math.PI) / 180;

    const earthRadiusKm = 6371;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
            Math.cos(toRadians(lat2)) *
            Math.sin(dLon / 2) ** 2;

    return (
        earthRadiusKm *
        2 *
        Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    );
};

const getAvailableStockInKg = async ({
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
                { $subtract: ["$quantityAvailable", "$quantityReserved"] },
                0,
            ],
        },
        $or: [
            { expiryDate: null },
            { expiryDate: { $exists: false } },
            { expiryDate: { $gt: new Date() } },
        ],
    })
        .session(session)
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

const getSHGWorkload = async ({ shgId, session }) => {
    const activeAllocations = await MFPOrderAllocation.find({
        shg: shgId,
        status: {
            $in: ["offered", "accepted", "partially_accepted"],
        },
    })
        .session(session)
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

const findEligibleSHGs = async ({
    buyerRequest,
    session,
}) => {
    const shgs = await SHG.find({
        verificationStatus: "approved",
        isActive: true,
        "location.type": "Point",
        "location.coordinates.0": { $exists: true },
        "location.coordinates.1": { $exists: true },
    })
        .session(session)
        .lean();

    const deliveryLocation = buyerRequest.deliveryLocation?.location;

    const eligibleSHGs = [];

    for (const shg of shgs) {
        const availableStockKg = await getAvailableStockInKg({
            shgId: shg._id,
            mfpProductId: buyerRequest.mfpProduct,
            gradeId: buyerRequest.grade,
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

        const workloadKg = await getSHGWorkload({
            shgId: shg._id,
            session,
        });

        eligibleSHGs.push({
            shg,
            availableStockKg,
            distanceKm,
            workloadKg,
        });
    }

    // Prioritize shorter distance, then lower active workload.
    eligibleSHGs.sort((a, b) => {
        if (a.distanceKm !== b.distanceKm) {
            return a.distanceKm - b.distanceKm;
        }

        return a.workloadKg - b.workloadKg;
    });

    return eligibleSHGs;
};

const createAllocationsForBuyerRequest = async ({
    buyerRequestId,
    performedBy,
}) => {
    if (
        !mongoose.Types.ObjectId.isValid(buyerRequestId) ||
        !mongoose.Types.ObjectId.isValid(performedBy)
    ) {
        throw new AppError("Invalid buyer request or performing user ID", 400);
    }

    const session = await mongoose.startSession();

    let result;

    try {
        await session.withTransaction(async () => {
            const buyerRequest = await MFPBuyerRequest.findById(
                buyerRequestId
            ).session(session);

            if (!buyerRequest) {
                throw new AppError("MFP buyer request not found", 404);
            }

            if (
                !["submitted", "matching", "allocation_pending"].includes(
                    buyerRequest.status
                )
            ) {
                throw new AppError(
                    "This buyer request cannot be allocated in its current status",
                    400
                );
            }

            const requestedQuantityKg = convertToKg(
                buyerRequest.requestedQuantity,
                buyerRequest.quantityUnit
            );

            if (requestedQuantityKg <= 0) {
                throw new AppError("Requested quantity must be greater than zero", 400);
            }

            buyerRequest.status = "matching";
            await buyerRequest.save({ session });

            const eligibleSHGs = await findEligibleSHGs({
                buyerRequest,
                session,
            });

            if (eligibleSHGs.length === 0) {
                buyerRequest.status = "failed";
                await buyerRequest.save({ session });

                result = {
                    buyerRequestId: buyerRequest._id,
                    allocatedQuantity: 0,
                    remainingQuantity: buyerRequest.requestedQuantity,
                    allocations: [],
                    message: "No eligible SHGs have available stock",
                };

                return;
            }

            let remainingQuantityKg = requestedQuantityKg;
            let totalAllocatedQuantityKg = 0;

            const allocations = [];

            const acceptanceDeadline = new Date(
                Date.now() + ACCEPTANCE_WINDOW_HOURS * 60 * 60 * 1000
            );

            for (const candidate of eligibleSHGs) {
                if (remainingQuantityKg <= 0) {
                    break;
                }

                if (allocations.length >= MAX_PRIMARY_SHGS) {
                    break;
                }

                const allocationQuantityKg = Math.min(
                    remainingQuantityKg,
                    candidate.availableStockKg
                );

                if (allocationQuantityKg <= 0) {
                    continue;
                }

                const allocationQuantity = convertFromKg(
                    allocationQuantityKg,
                    buyerRequest.quantityUnit
                );

                const allocationId = new mongoose.Types.ObjectId();

                const allocation = new MFPOrderAllocation({
                    _id: allocationId,
                    allocationNumber: generateAllocationNumber(),
                    buyerRequest: buyerRequest._id,
                    shg: candidate.shg._id,
                    mfpProduct: buyerRequest.mfpProduct,
                    grade: buyerRequest.grade,
                    allocatedQuantity: allocationQuantity,
                    acceptedQuantity: 0,
                    rejectedQuantity: 0,
                    quantityUnit: buyerRequest.quantityUnit,
                    allocationType: "primary",
                    status: "offered",
                    acceptanceDeadline,
                    distanceKm: candidate.distanceKm,
                    shgLocationSnapshot: candidate.shg.location,
                    deliveryLocationSnapshot:
                        buyerRequest.deliveryLocation.location,
                    stockReserved: false,
                    reservedBatches: [],
                });

                const reservedBatches = await reserveInventoryForAllocation({
                    shgId: candidate.shg._id,
                    mfpProductId: buyerRequest.mfpProduct,
                    gradeId: buyerRequest.grade,
                    quantity: allocationQuantity,
                    quantityUnit: buyerRequest.quantityUnit,
                    allocationId,
                    performedBy,
                    session,
                });

                allocation.reservedBatches = reservedBatches;
                allocation.stockReserved = true;

                await allocation.save({ session });

                allocations.push(allocation);

                totalAllocatedQuantityKg += allocationQuantityKg;
                remainingQuantityKg -= allocationQuantityKg;
            }

            buyerRequest.totalAllocatedQuantity = convertFromKg(
                totalAllocatedQuantityKg,
                buyerRequest.quantityUnit
            );

            buyerRequest.remainingQuantity = convertFromKg(
                remainingQuantityKg,
                buyerRequest.quantityUnit
            );

            buyerRequest.status =
                remainingQuantityKg <= 0
                    ? "awaiting_shg_acceptance"
                    : totalAllocatedQuantityKg > 0
                        ? "partially_allocated"
                        : "failed";

            buyerRequest.matchingCompletedAt = new Date();
            buyerRequest.allocationCompletedAt = new Date();

            await buyerRequest.save({ session });

            result = {
                buyerRequestId: buyerRequest._id,
                allocatedQuantity: buyerRequest.totalAllocatedQuantity,
                remainingQuantity: buyerRequest.remainingQuantity,
                allocations,
                message:
                    remainingQuantityKg <= 0
                        ? "Primary SHG allocations created successfully"
                        : "Partial allocation completed; requested quantity remains unallocated",
            };
        });

        return result;
    } catch (error) {
        throw error;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    createAllocationsForBuyerRequest,
    calculateDistanceKm,
    findEligibleSHGs,
};
