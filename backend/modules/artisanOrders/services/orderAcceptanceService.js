
const mongoose = require("mongoose");

const Artisan = require("../../artisans/models/artisanModel");
const ArtisanOrder = require("../models/artisanOrderModel");
const ArtisanProduct = require("../../artisans/models/artisanProductModel");

const getError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const getArtisan = async (userId, session) => {
    const artisan = await Artisan.findOne({
        user: userId,
        verificationStatus: "approved",
    }).session(session);

    if (!artisan) {
        throw getError("Verified artisan profile not found", 404);
    }

    return artisan;
};

const restoreOrderStock = async (order, session) => {
    const operations = order.items.map((item) => ({
        updateOne: {
            filter: { _id: item.product },
            update: {
                $inc: {
                    availableQuantity: item.quantity,
                },
            },
        },
    }));

    if (operations.length > 0) {
        await ArtisanProduct.bulkWrite(operations, { session });
    }
};

const acceptOrder = async ({ userId, orderId }) => {
    if (!mongoose.isValidObjectId(orderId)) {
        throw getError("Invalid order ID");
    }

    const session = await mongoose.startSession();

    let acceptedOrder;

    try {
        await session.withTransaction(async () => {
            const artisan = await getArtisan(userId, session);

            const now = new Date();

            const order = await ArtisanOrder.findOne({
                _id: orderId,
                artisan: artisan._id,
            }).session(session);

            if (!order) {
                throw getError("Order not found", 404);
            }

            if (order.orderStatus !== "pending_acceptance") {
                throw getError(
                    "This order is no longer awaiting acceptance",
                    409
                );
            }

            if (now >= order.acceptanceDeadline) {
                throw getError(
                    "The 72-hour acceptance deadline has expired",
                    409
                );
            }

            const pickupDate = new Date(now);

            pickupDate.setDate(
                pickupDate.getDate() +
                order.preparationTimeDays +
                order.bufferTimeDays
            );

            acceptedOrder = await ArtisanOrder.findOneAndUpdate(
                {
                    _id: order._id,
                    artisan: artisan._id,
                    orderStatus: "pending_acceptance",
                    acceptanceDeadline: { $gt: now },
                },
                {
                    $set: {
                        orderStatus: "preparing",
                        acceptedAt: now,
                        pickupDate,
                    },
                },
                {
                    new: true,
                    session,
                }
            );

            if (!acceptedOrder) {
                throw getError(
                    "Order could not be accepted. Its deadline may have expired.",
                    409
                );
            }
        });

        return acceptedOrder;
    } finally {
        await session.endSession();
    }
};

const rejectOrder = async ({
    userId,
    orderId,
    rejectionReason,
}) => {
    if (!mongoose.isValidObjectId(orderId)) {
        throw getError("Invalid order ID");
    }

    if (
        typeof rejectionReason !== "string" ||
        !rejectionReason.trim()
    ) {
        throw getError("A rejection reason is required");
    }

    const session = await mongoose.startSession();

    let rejectedOrder;

    try {
        await session.withTransaction(async () => {
            const artisan = await getArtisan(userId, session);

            const order = await ArtisanOrder.findOne({
                _id: orderId,
                artisan: artisan._id,
                orderStatus: "pending_acceptance",
            }).session(session);

            if (!order) {
                throw getError(
                    "Pending order not found",
                    404
                );
            }

            const now = new Date();

            if (now >= order.acceptanceDeadline) {
                throw getError(
                    "The acceptance deadline has expired. This order must be handled by the deadline cancellation process.",
                    409
                );
            }

            rejectedOrder = await ArtisanOrder.findOneAndUpdate(
                {
                    _id: order._id,
                    artisan: artisan._id,
                    orderStatus: "pending_acceptance",
                    acceptanceDeadline: { $gt: now },
                },
                {
                    $set: {
                        orderStatus: "rejected",
                        rejectedAt: now,
                        rejectionReason: rejectionReason.trim(),
                    },
                },
                {
                    new: true,
                    session,
                }
            );

            if (!rejectedOrder) {
                throw getError(
                    "Order could not be rejected",
                    409
                );
            }

            await restoreOrderStock(order, session);
        });

        return rejectedOrder;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    acceptOrder,
    rejectOrder,
};
