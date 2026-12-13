
const mongoose = require("mongoose");

const MFPOrderAllocation = require("../models/mfpOrderAllocationModel");
const MFPBuyerRequest = require("../models/mfpBuyerRequestModel");
const SHGFulfillment = require("../models/shgFulfillmentModel");

const {
    releaseInventoryReservation,
} = require("../../inventory/services/inventoryReservationService");

const AppError = require("../../../shared/utils/AppError");

const {
    convertToKg,
    convertFromKg,
} = require("../../inventory/services/inventoryReservationService");

const getAllocationForSHG = async ({
    allocationId,
    shgId,
    session,
}) => {
    if (
        !mongoose.Types.ObjectId.isValid(allocationId) ||
        !mongoose.Types.ObjectId.isValid(shgId)
    ) {
        throw new AppError("Invalid allocation or SHG ID", 400);
    }

    const allocation = await MFPOrderAllocation.findOne({
        _id: allocationId,
        shg: shgId,
    }).session(session);

    if (!allocation) {
        throw new AppError("Allocation not found for this SHG", 404);
    }

    return allocation;
};

const updateBuyerRequestTotals = async ({
    buyerRequestId,
    session,
}) => {
    const buyerRequest = await MFPBuyerRequest.findById(
        buyerRequestId
    ).session(session);

    if (!buyerRequest) {
        throw new AppError("Buyer request not found", 404);
    }

    const allocations = await MFPOrderAllocation.find({
        buyerRequest: buyerRequestId,
        allocationType: "primary",
        status: {
            $nin: ["cancelled", "replacement_pending"],
        },
    })
        .session(session)
        .lean();

    let totalAllocatedKg = 0;
    let totalAcceptedKg = 0;
    let totalRejectedKg = 0;

    for (const allocation of allocations) {
        totalAllocatedKg += convertToKg(
            allocation.allocatedQuantity,
            allocation.quantityUnit
        );

        totalAcceptedKg += convertToKg(
            allocation.acceptedQuantity || 0,
            allocation.quantityUnit
        );

        totalRejectedKg += convertToKg(
            allocation.rejectedQuantity || 0,
            allocation.quantityUnit
        );
    }

    const requestedKg = convertToKg(
        buyerRequest.requestedQuantity,
        buyerRequest.quantityUnit
    );

    const remainingKg = Math.max(
        0,
        requestedKg - totalAllocatedKg
    );

    buyerRequest.totalAllocatedQuantity = convertFromKg(
        totalAllocatedKg,
        buyerRequest.quantityUnit
    );

    buyerRequest.totalAcceptedQuantity = convertFromKg(
        totalAcceptedKg,
        buyerRequest.quantityUnit
    );

    buyerRequest.totalRejectedQuantity = convertFromKg(
        totalRejectedKg,
        buyerRequest.quantityUnit
    );

    buyerRequest.remainingQuantity = convertFromKg(
        remainingKg,
        buyerRequest.quantityUnit
    );

    const pendingAllocations = allocations.filter((allocation) =>
        ["offered", "partially_accepted"].includes(allocation.status)
    );

    const acceptedKg = totalAcceptedKg;

    if (
        acceptedKg >= requestedKg &&
        pendingAllocations.length === 0
    ) {
        buyerRequest.status = "fully_accepted";
    } else if (
        acceptedKg > 0 &&
        pendingAllocations.length === 0
    ) {
        buyerRequest.status = "partially_accepted";
    } else if (pendingAllocations.length > 0) {
        buyerRequest.status = "awaiting_shg_acceptance";
    } else if (totalRejectedKg > 0 || remainingKg > 0) {
        buyerRequest.status = "replacement_pending";
    }

    await buyerRequest.save({ session });

    return buyerRequest;
};

const acceptSHGAllocation = async ({
    allocationId,
    shgId,
    acceptedQuantity,
    performedBy,
}) => {
    if (!mongoose.Types.ObjectId.isValid(performedBy)) {
        throw new AppError("Invalid performing user ID", 400);
    }

    const session = await mongoose.startSession();

    let result;

    try {
        await session.withTransaction(async () => {
            const allocation = await getAllocationForSHG({
                allocationId,
                shgId,
                session,
            });

            if (allocation.status !== "offered") {
                throw new AppError(
                    "This allocation is no longer awaiting acceptance",
                    400
                );
            }

            if (new Date() > new Date(allocation.acceptanceDeadline)) {
                throw new AppError(
                    "The acceptance deadline has expired",
                    400
                );
            }

            const requestedAcceptance =
                acceptedQuantity === undefined
                    ? allocation.allocatedQuantity
                    : Number(acceptedQuantity);

            if (
                !Number.isFinite(requestedAcceptance) ||
                requestedAcceptance <= 0 ||
                requestedAcceptance > allocation.allocatedQuantity
            ) {
                throw new AppError(
                    "Accepted quantity must be greater than zero and cannot exceed the allocated quantity",
                    400
                );
            }

            const unacceptedQuantity =
                allocation.allocatedQuantity - requestedAcceptance;

            if (unacceptedQuantity > 0) {
                const releasedBatches =
                    allocation.reservedBatches.map((batch) => ({
                        inventoryBatch: batch.inventoryBatch,
                        quantity: batch.quantity,
                    }));

                const releaseRatio =
                    unacceptedQuantity / allocation.allocatedQuantity;

                const batchesToRelease = releasedBatches.map((batch) => ({
                    inventoryBatch: batch.inventoryBatch,
                    quantity: Number(
                        (batch.quantity * releaseRatio).toFixed(6)
                    ),
                }));

                await releaseInventoryReservation({
                    reservedBatches: batchesToRelease,
                    allocationId: allocation._id,
                    performedBy,
                    session,
                });

                allocation.reservedBatches = releasedBatches
                    .map((batch, index) => ({
                        inventoryBatch: batch.inventoryBatch,
                        quantity: Number(
                            (
                                batch.quantity -
                                batchesToRelease[index].quantity
                            ).toFixed(6)
                        ),
                    }))
                    .filter((batch) => batch.quantity > 0);
            }

            allocation.acceptedQuantity = requestedAcceptance;
            allocation.rejectedQuantity = unacceptedQuantity;
            allocation.status =
                unacceptedQuantity > 0
                    ? "partially_accepted"
                    : "accepted";

            allocation.respondedAt = new Date();
            allocation.stockReserved =
                allocation.reservedBatches.length > 0;

            await allocation.save({ session });

            const fulfillment = new SHGFulfillment({
                fulfillmentNumber: `FUL-${Date.now()}-${allocation._id
                    .toString()
                    .slice(-6)
                    .toUpperCase()}`,
                buyerRequest: allocation.buyerRequest,
                allocation: allocation._id,
                shg: allocation.shg,
                mfpProduct: allocation.mfpProduct,
                grade: allocation.grade,
                allocatedQuantity: allocation.allocatedQuantity,
                confirmedQuantity: requestedAcceptance,
                quantityUnit: allocation.quantityUnit,
                status: "accepted",
                acceptedAt: new Date(),
            });

            await fulfillment.save({ session });

            const buyerRequest = await updateBuyerRequestTotals({
                buyerRequestId: allocation.buyerRequest,
                session,
            });

            result = {
                allocation,
                fulfillment,
                buyerRequest,
            };
        });

        return result;
    } finally {
        await session.endSession();
    }
};

const rejectSHGAllocation = async ({
    allocationId,
    shgId,
    rejectionReason,
    performedBy,
}) => {
    if (!mongoose.Types.ObjectId.isValid(performedBy)) {
        throw new AppError("Invalid performing user ID", 400);
    }

    if (!rejectionReason || !rejectionReason.trim()) {
        throw new AppError("Rejection reason is required", 400);
    }

    const session = await mongoose.startSession();

    let result;

    try {
        await session.withTransaction(async () => {
            const allocation = await getAllocationForSHG({
                allocationId,
                shgId,
                session,
            });

            if (allocation.status !== "offered") {
                throw new AppError(
                    "This allocation is no longer awaiting a response",
                    400
                );
            }

            if (new Date() > new Date(allocation.acceptanceDeadline)) {
                throw new AppError(
                    "The acceptance deadline has expired",
                    400
                );
            }

            if (
                allocation.stockReserved &&
                allocation.reservedBatches.length > 0
            ) {
                await releaseInventoryReservation({
                    reservedBatches: allocation.reservedBatches,
                    allocationId: allocation._id,
                    performedBy,
                    session,
                });
            }

            allocation.rejectedQuantity = allocation.allocatedQuantity;
            allocation.acceptedQuantity = 0;
            allocation.status = "rejected";
            allocation.rejectionReason = rejectionReason.trim();
            allocation.respondedAt = new Date();
            allocation.stockReserved = false;
            allocation.reservedBatches = [];

            await allocation.save({ session });

            const buyerRequest = await updateBuyerRequestTotals({
                buyerRequestId: allocation.buyerRequest,
                session,
            });

            result = {
                allocation,
                buyerRequest,
            };
        });

        return result;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    acceptSHGAllocation,
    rejectSHGAllocation,
    updateBuyerRequestTotals,
};
