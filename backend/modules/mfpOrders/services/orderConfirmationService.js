
const mongoose = require("mongoose");
const crypto = require("crypto");

const MFPBuyerRequest = require("../models/mfpBuyerRequestModel");
const MFPOrder = require("../models/mfpOrderModel");
const MFPOrderAllocation = require("../models/mfpOrderAllocationModel");
const SHGFulfillment = require("../models/shgFulfillmentModel");

const AppError = require("../../../shared/utils/AppError");

const {
    convertToKg,
    convertFromKg,
} = require("../../inventory/services/inventoryReservationService");

const generateOrderNumber = () => {
    return `MFP-${Date.now()}-${crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase()}`;
};

const confirmMFPBuyerOrder = async ({ buyerRequestId }) => {
    if (!mongoose.Types.ObjectId.isValid(buyerRequestId)) {
        throw new AppError("Invalid buyer request ID", 400);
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

            // Prevent duplicate consolidated orders.
            const existingOrder = await MFPOrder.findOne({
                buyerRequest: buyerRequest._id,
            }).session(session);

            if (existingOrder) {
                result = existingOrder;
                return;
            }

            // Fetch every allocation, including primary and replacement.
            const allAllocations = await MFPOrderAllocation.find({
                buyerRequest: buyerRequest._id,
            }).session(session);

            if (!allAllocations.length) {
                throw new AppError(
                    "No SHG allocations found for this request",
                    409
                );
            }

            // Do not confirm while any offer is unresolved.
            const unresolvedStatuses = [
                "offered",
                "replacement_pending",
            ];

            const unresolvedAllocations = allAllocations.filter(
                allocation =>
                    unresolvedStatuses.includes(allocation.status)
            );

            if (unresolvedAllocations.length > 0) {
                throw new AppError(
                    "Cannot confirm order while SHG allocations or replacements are pending",
                    409
                );
            }

            // Accepted allocations must have fulfilment records.
            const acceptedAllocations = allAllocations.filter(
                allocation =>
                    ["accepted", "partially_accepted"].includes(
                        allocation.status
                    ) &&
                    allocation.acceptedQuantity > 0
            );

            if (!acceptedAllocations.length) {
                throw new AppError(
                    "No SHG allocations have been accepted",
                    409
                );
            }

            const acceptedAllocationIds = acceptedAllocations.map(
                allocation => allocation._id
            );

            const fulfillments = await SHGFulfillment.find({
                buyerRequest: buyerRequest._id,
                allocation: { $in: acceptedAllocationIds },
                status: { $ne: "cancelled" },
            }).session(session);

            if (
                fulfillments.length !== acceptedAllocations.length
            ) {
                throw new AppError(
                    "Some accepted allocations do not have fulfilment records",
                    409
                );
            }

            // All accepted fulfilments must pass inspection.
            const fulfillmentByAllocation = new Map(
                fulfillments.map(fulfillment => [
                    fulfillment.allocation.toString(),
                    fulfillment,
                ])
            );

            for (const allocation of acceptedAllocations) {
                const fulfillment = fulfillmentByAllocation.get(
                    allocation._id.toString()
                );

                if (
                    !fulfillment ||
                    ![
                        "inspection_passed",
                        "ready_for_pickup",
                        "picked_up",
                        "in_transit",
                        "delivered",
                    ].includes(fulfillment.status)
                ) {
                    throw new AppError(
                        "All accepted SHG fulfilments must pass quality inspection before order confirmation",
                        409
                    );
                }
            }

            // Normalize quantities to kilograms.
            const totalAcceptedKg = acceptedAllocations.reduce(
                (total, allocation) => {
                    return total + convertToKg(
                        allocation.acceptedQuantity,
                        allocation.quantityUnit
                    );
                },
                0
            );

            if (totalAcceptedKg <= 0) {
                throw new AppError(
                    "Confirmed quantity must be greater than zero",
                    400
                );
            }

            const requestedQuantityKg = convertToKg(
                buyerRequest.requestedQuantity,
                buyerRequest.quantityUnit
            );

            if (totalAcceptedKg > requestedQuantityKg) {
                throw new AppError(
                    "Accepted quantity exceeds the buyer's requested quantity",
                    409
                );
            }

            const confirmedQuantity = convertFromKg(
                totalAcceptedKg,
                buyerRequest.quantityUnit
            );

            const isFullyConfirmed =
                totalAcceptedKg === requestedQuantityKg;

            const order = new MFPOrder({
                orderNumber: generateOrderNumber(),
                buyerRequest: buyerRequest._id,
                buyer: buyerRequest.buyer,
                mfpProduct: buyerRequest.mfpProduct,
                grade: buyerRequest.grade,
                requestedQuantity: buyerRequest.requestedQuantity,
                confirmedQuantity,
                quantityUnit: buyerRequest.quantityUnit,
                deliveryLocation: buyerRequest.deliveryLocation,
                status: isFullyConfirmed
                    ? "confirmed"
                    : "partially_confirmed",
                paymentStatus: "pending",
                confirmedAt: new Date(),
            });

            await order.save({ session });

            buyerRequest.status = isFullyConfirmed
                ? "fulfilled"
                : "partially_accepted";

            buyerRequest.totalAcceptedQuantity = confirmedQuantity;

            buyerRequest.fulfilledAt = isFullyConfirmed
                ? new Date()
                : null;

            await buyerRequest.save({ session });

            result = order;
        });

        return result;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    confirmMFPBuyerOrder,
};
