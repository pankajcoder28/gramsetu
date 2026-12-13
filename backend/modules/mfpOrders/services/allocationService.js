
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
                {
                    $subtract: [
                        "$quantityAvailable",
                        { $ifNull: ["$quantityReserved", 0] },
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
    })
        .session(session)
        .lean();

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

        const workloadKg = await getSHGWorkload({
            shgId: shg._id,
            session,
        });

        eligibleSHGs.push({
            shg,
            availableStockKg,
            workloadKg,
        });
    }

    // Prioritize lower active workload, then greater available stock.
    eligibleSHGs.sort((a, b) => {
        if (a.workloadKg !== b.workloadKg) {
            return a.workloadKg - b.workloadKg;
        }

        return b.availableStockKg - a.availableStockKg;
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
                ![
                    "submitted",
                    "matching",
                    "allocation_pending",
                    "failed",
                ].includes(buyerRequest.status)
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
    findEligibleSHGs,
};
