
const SHG = require("../../shgs/models/shgModel");
const InventoryBatch = require("../../inventory/models/inventoryBatchModel");
const MFPOrderAllocation = require("../models/mfpOrderAllocationModel");

const {
    convertToKg,
} = require("../../inventory/services/inventoryReservationService");

const AppError = require("../../../shared/utils/AppError");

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
    session,
    limit = 20,
}) => {
    if (!mfpProductId || !gradeId) {
        throw new AppError(
            "MFP product and grade are required for SHG matching",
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

        const activeWorkloadKg = await getSHGActiveWorkload({
            shgId: shg._id,
            session,
        });

        matchingSHGs.push({
            shg: {
                _id: shg._id,
                name: shg.name,
                groupName: shg.groupName,
            },
            availableStockKg,
            activeWorkloadKg,
        });
    }

    matchingSHGs.sort((a, b) => {
        if (a.activeWorkloadKg !== b.activeWorkloadKg) {
            return a.activeWorkloadKg - b.activeWorkloadKg;
        }

        return b.availableStockKg - a.availableStockKg;
    });

    return matchingSHGs.slice(0, safeLimit);
};

module.exports = {
    getSHGAvailableInventory,
    getSHGActiveWorkload,
    findMatchingSHGs,
};
