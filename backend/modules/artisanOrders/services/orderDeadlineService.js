
const mongoose = require("mongoose");

const ArtisanOrder = require("../models/artisanOrderModel");
const ArtisanProduct = require("../../artisans/models/artisanProductModel");

const processExpiredOrders = async () => {
    const now = new Date();

    const expiredOrders = await ArtisanOrder.find({
        orderStatus: "pending_acceptance",
        acceptanceDeadline: { $lte: now },
    })
        .select("_id")
        .limit(100)
        .lean();

    let cancelledCount = 0;
    let skippedCount = 0;

    for (const expiredOrder of expiredOrders) {
        const session = await mongoose.startSession();

        try {
            await session.withTransaction(async () => {
                const order = await ArtisanOrder.findOne({
                    _id: expiredOrder._id,
                    orderStatus: "pending_acceptance",
                    acceptanceDeadline: { $lte: now },
                }).session(session);

                // Another process may already have handled this order.
                if (!order) {
                    skippedCount++;
                    return;
                }

                const updatedOrder = await ArtisanOrder.findOneAndUpdate(
                    {
                        _id: order._id,
                        orderStatus: "pending_acceptance",
                        acceptanceDeadline: { $lte: now },
                    },
                    {
                        $set: {
                            orderStatus: "cancelled",
                            cancelledAt: now,
                            cancellationReason:
                                "Automatically cancelled because the artisan did not respond within 72 hours.",
                            ...(order.paymentStatus === "paid"
                                ? { paymentStatus: "refund_pending" }
                                : {}),
                        },
                    },
                    {
                        new: true,
                        session,
                    }
                );

                if (!updatedOrder) {
                    skippedCount++;
                    return;
                }

                // Restore the stock reserved when this order was created.
                const stockOperations = order.items.map((item) => ({
                    updateOne: {
                        filter: { _id: item.product },
                        update: {
                            $inc: {
                                availableQuantity: item.quantity,
                            },
                        },
                    },
                }));

                if (stockOperations.length > 0) {
                    await ArtisanProduct.bulkWrite(stockOperations, {
                        session,
                    });
                }

                cancelledCount++;
            });
        } finally {
            await session.endSession();
        }
    }

    return {
        checkedCount: expiredOrders.length,
        cancelledCount,
        skippedCount,
        processedAt: now,
    };
};

module.exports = {
    processExpiredOrders,
};
