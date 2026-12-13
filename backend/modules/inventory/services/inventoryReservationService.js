
const mongoose = require("mongoose");

const InventoryBatch = require("../models/inventoryBatchModel");
const { createStockMovement } = require("./stockMovementService");

const UNIT_TO_KG = {
    gram: 0.001,
    kg: 1,
    quintal: 100,
    tonne: 1000
};

const roundQuantity = (value) => Number(value.toFixed(6));

const convertToKg = (quantity, unit) => {
    const factor = UNIT_TO_KG[unit];

    if (!factor) {
        throw new Error(`Unsupported inventory unit: ${unit}`);
    }

    return quantity * factor;
};

const convertFromKg = (quantity, unit) => {
    const factor = UNIT_TO_KG[unit];

    if (!factor) {
        throw new Error(`Unsupported quantity unit: ${unit}`);
    }

    return roundQuantity(quantity / factor);
};

const validateOperation = ({ session, allocationId, performedBy }) => {
    if (!session) {
        throw new Error("MongoDB transaction session is required.");
    }

    if (!mongoose.isValidObjectId(allocationId)) {
        throw new Error("Valid allocation ID is required.");
    }

    if (!mongoose.isValidObjectId(performedBy)) {
        throw new Error("Valid user ID is required for stock movement history.");
    }
};

// Reserve physical stock without reducing quantityAvailable.
const reserveInventoryForAllocation = async ({
    shgId,
    mfpProductId,
    gradeId,
    quantity,
    quantityUnit,
    allocationId,
    performedBy,
    session
}) => {
    validateOperation({ session, allocationId, performedBy });

    if (
        !mongoose.isValidObjectId(shgId) ||
        !mongoose.isValidObjectId(mfpProductId) ||
        !mongoose.isValidObjectId(gradeId)
    ) {
        throw new Error("Invalid SHG, MFP product, or grade ID.");
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error("Reservation quantity must be greater than zero.");
    }

    const requiredKg = convertToKg(quantity, quantityUnit);

    const batches = await InventoryBatch.find({
        shg: shgId,
        mfpProduct: mfpProductId,
        grade: gradeId,
        category: "raw_material",
        status: "active",
        $or: [
            { expiryDate: null },
            { expiryDate: { $exists: false } },
            { expiryDate: { $gt: new Date() } }
        ]
    })
        .sort({ expiryDate: 1, receivedAt: 1 })
        .session(session);

    let remainingKg = requiredKg;
    const reservedBatches = [];

    for (const batch of batches) {
        if (remainingKg <= 0.000001) break;

        if (!UNIT_TO_KG[batch.unit]) continue;

        const availableKg =
            convertToKg(batch.quantityAvailable, batch.unit) -
            convertToKg(batch.quantityReserved || 0, batch.unit);

        if (availableKg <= 0) continue;

        const reserveKg = Math.min(availableKg, remainingKg);
        const reserveQuantity = convertFromKg(reserveKg, batch.unit);

        const updatedBatch = await InventoryBatch.findOneAndUpdate(
            {
                _id: batch._id,
                status: "active",
                quantityAvailable: { $gte: reserveQuantity },
                $expr: {
                    $lte: [
                        {
                            $add: [
                                { $ifNull: ["$quantityReserved", 0] },
                                reserveQuantity
                            ]
                        },
                        "$quantityAvailable"
                    ]
                }
            },
            {
                $inc: {
                    quantityReserved: reserveQuantity
                }
            },
            {
                new: true,
                session
            }
        );

        if (!updatedBatch) {
            throw new Error(
                "Inventory changed during reservation. Retry allocation."
            );
        }

        await createStockMovement(
            {
                shg: shgId,
                inventoryBatch: batch._id,
                movementType: "reservation",
                quantity: reserveQuantity,
                previousQuantity: batch.quantityAvailable,
                newQuantity: batch.quantityAvailable,
                unit: batch.unit,
                source: "shg",
                destination: "order",
                referenceType: "allocation",
                referenceId: allocationId,
                performedBy,
                remarks: `Reserved ${reserveQuantity} ${batch.unit} for MFP allocation.`
            },
            session
        );

        reservedBatches.push({
            inventoryBatch: batch._id,
            quantity: reserveQuantity
        });

        remainingKg -= reserveKg;
    }

    if (remainingKg > 0.000001) {
        throw new Error(
            "Insufficient unreserved inventory for this allocation."
        );
    }

    return reservedBatches;
};

// Release only the batches reserved by this allocation.
const releaseInventoryReservation = async ({
    reservedBatches,
    allocationId,
    performedBy,
    session
}) => {
    validateOperation({ session, allocationId, performedBy });

    if (!Array.isArray(reservedBatches)) {
        throw new Error("Reserved batch details are required.");
    }

    for (const reservation of reservedBatches) {
        const batch = await InventoryBatch.findOneAndUpdate(
            {
                _id: reservation.inventoryBatch,
                quantityReserved: { $gte: reservation.quantity }
            },
            {
                $inc: {
                    quantityReserved: -reservation.quantity
                }
            },
            {
                new: true,
                session
            }
        );

        if (!batch) {
            throw new Error("Could not safely release inventory reservation.");
        }

        await createStockMovement(
            {
                shg: batch.shg,
                inventoryBatch: batch._id,
                movementType: "reservation_release",
                quantity: reservation.quantity,
                previousQuantity: batch.quantityAvailable,
                newQuantity: batch.quantityAvailable,
                unit: batch.unit,
                source: "order",
                destination: "shg",
                referenceType: "allocation",
                referenceId: allocationId,
                performedBy,
                remarks: `Released ${reservation.quantity} ${batch.unit} reservation.`
            },
            session
        );
    }
};

// Consume reserved stock after the allocation is fulfilled/picked up.
const consumeReservedInventory = async ({
    reservedBatches,
    allocationId,
    performedBy,
    session
}) => {
    validateOperation({ session, allocationId, performedBy });

    if (!Array.isArray(reservedBatches)) {
        throw new Error("Reserved batch details are required.");
    }

    for (const reservation of reservedBatches) {
        const batch = await InventoryBatch.findOneAndUpdate(
            {
                _id: reservation.inventoryBatch,
                quantityAvailable: { $gte: reservation.quantity },
                quantityReserved: { $gte: reservation.quantity }
            },
            {
                $inc: {
                    quantityAvailable: -reservation.quantity,
                    quantityReserved: -reservation.quantity
                }
            },
            {
                new: true,
                session
            }
        );

        if (!batch) {
            throw new Error("Could not safely consume reserved inventory.");
        }

        if (batch.quantityAvailable === 0) {
            batch.status = "depleted";
            await batch.save({ session });
        }

        await createStockMovement(
            {
                shg: batch.shg,
                inventoryBatch: batch._id,
                movementType: "consumption",
                quantity: reservation.quantity,
                previousQuantity:
                    batch.quantityAvailable + reservation.quantity,
                newQuantity: batch.quantityAvailable,
                unit: batch.unit,
                source: "shg",
                destination: "buyer",
                referenceType: "allocation",
                referenceId: allocationId,
                performedBy,
                remarks: "Reserved inventory consumed for MFP buyer allocation."
            },
            session
        );
    }
};

module.exports = {
    reserveInventoryForAllocation,
    releaseInventoryReservation,
    consumeReservedInventory,
    convertToKg,
    convertFromKg
};
