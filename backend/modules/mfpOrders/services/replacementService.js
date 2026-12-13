
const mongoose = require("mongoose");
const crypto = require("crypto");

const MFPBuyerRequest = require("../models/mfpBuyerRequestModel");
const MFPOrderAllocation = require("../models/mfpOrderAllocationModel");

const {
    findMatchingSHGs,
} = require("./shgMatchingService");

const {
    reserveInventoryForAllocation,
    convertToKg,
    convertFromKg,
} = require("../../inventory/services/inventoryReservationService");

const AppError = require("../../../shared/utils/AppError");

const ACCEPTANCE_WINDOW_HOURS = 72;
const BACKUP_CANDIDATE_COUNT = 2;

const generateAllocationNumber = () => {
    return `ALLOC-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

const getReplacementQuantityKg = (allocation) => {
    const rejectedQuantity = Number(allocation.rejectedQuantity || 0);

    if (rejectedQuantity > 0) {
        return convertToKg(
            rejectedQuantity,
            allocation.quantityUnit
        );
    }

    if (["rejected", "expired"].includes(allocation.status)) {
        return convertToKg(
            allocation.allocatedQuantity,
            allocation.quantityUnit
        );
    }

    return 0;
};

const getAlreadyAssignedSHGIds = async ({
    buyerRequestId,
    session,
}) => {
    const allocations = await MFPOrderAllocation.find({
        buyerRequest: buyerRequestId,
        status: {
            $nin: ["cancelled", "replacement_pending"],
        },
    })
        .select("shg")
        .session(session)
        .lean();

    return allocations.map((allocation) =>
        allocation.shg.toString()
    );
};

const createReplacementForAllocation = async ({
    failedAllocationId,
    performedBy,
}) => {
    if (
        !mongoose.Types.ObjectId.isValid(failedAllocationId) ||
        !mongoose.Types.ObjectId.isValid(performedBy)
    ) {
        throw new AppError(
            "Invalid allocation or performing user ID",
            400
        );
    }

    const session = await mongoose.startSession();

    let result;

    try {
        await session.withTransaction(async () => {
            const failedAllocation =
                await MFPOrderAllocation.findById(
                    failedAllocationId
                ).session(session);

            if (!failedAllocation) {
                throw new AppError(
                    "Original allocation not found",
                    404
                );
            }

            if (
                !["rejected", "expired", "partially_accepted"].includes(
                    failedAllocation.status
                )
            ) {
                throw new AppError(
                    "This allocation does not have a replaceable quantity",
                    400
                );
            }

            const existingReplacement =
                await MFPOrderAllocation.findOne({
                    replacesAllocation: failedAllocation._id,
                    status: {
                        $nin: ["cancelled", "rejected", "expired"],
                    },
                }).session(session);

            if (existingReplacement) {
                throw new AppError(
                    "An active replacement allocation already exists",
                    409
                );
            }

            const buyerRequest = await MFPBuyerRequest.findById(
                failedAllocation.buyerRequest
            ).session(session);

            if (!buyerRequest) {
                throw new AppError(
                    "Buyer request not found",
                    404
                );
            }

            const replacementQuantityKg =
                getReplacementQuantityKg(failedAllocation);

            if (replacementQuantityKg <= 0) {
                throw new AppError(
                    "No rejected or expired quantity is available for replacement",
                    400
                );
            }

            const alreadyAssignedSHGIds =
                await getAlreadyAssignedSHGIds({
                    buyerRequestId: buyerRequest._id,
                    session,
                });

            const matchingSHGs = await findMatchingSHGs({
                mfpProductId: buyerRequest.mfpProduct,
                gradeId: buyerRequest.grade,
                deliveryLocation:
                    buyerRequest.deliveryLocation.location,
                session,
                limit: 100,
            });

            const availableCandidates = matchingSHGs.filter(
                (candidate) =>
                    !alreadyAssignedSHGIds.includes(
                        candidate.shg._id.toString()
                    )
            );

            if (availableCandidates.length === 0) {
                buyerRequest.status = "replacement_pending";
                await buyerRequest.save({ session });

                result = {
                    replacementCreated: false,
                    replacementQuantity: convertFromKg(
                        replacementQuantityKg,
                        buyerRequest.quantityUnit
                    ),
                    backupCandidates: [],
                    message:
                        "No eligible replacement SHGs are currently available",
                };

                return;
            }

            const selectedCandidate = availableCandidates[0];

            const backupCandidates = availableCandidates
                .slice(1, BACKUP_CANDIDATE_COUNT + 1)
                .map((candidate) => ({
                    shgId: candidate.shg._id,
                    shgName:
                        candidate.shg.name ||
                        candidate.shg.groupName,
                    availableStockKg: candidate.availableStockKg,
                    distanceKm: candidate.distanceKm,
                }));

            const allocationQuantity = convertFromKg(
                Math.min(
                    replacementQuantityKg,
                    selectedCandidate.availableStockKg
                ),
                buyerRequest.quantityUnit
            );

            if (allocationQuantity <= 0) {
                throw new AppError(
                    "Selected replacement SHG has insufficient stock",
                    409
                );
            }

            const allocationId = new mongoose.Types.ObjectId();

            const replacementAllocation =
                new MFPOrderAllocation({
                    _id: allocationId,
                    allocationNumber: generateAllocationNumber(),
                    buyerRequest: buyerRequest._id,
                    shg: selectedCandidate.shg._id,
                    mfpProduct: buyerRequest.mfpProduct,
                    grade: buyerRequest.grade,
                    allocatedQuantity: allocationQuantity,
                    acceptedQuantity: 0,
                    rejectedQuantity: 0,
                    quantityUnit: buyerRequest.quantityUnit,
                    allocationType: "replacement",
                    replacesAllocation: failedAllocation._id,
                    status: "offered",
                    acceptanceDeadline: new Date(
                        Date.now() +
                            ACCEPTANCE_WINDOW_HOURS * 60 * 60 * 1000
                    ),
                    distanceKm: selectedCandidate.distanceKm,
                    shgLocationSnapshot:
                        selectedCandidate.shg.location,
                    deliveryLocationSnapshot:
                        buyerRequest.deliveryLocation.location,
                    stockReserved: false,
                    reservedBatches: [],
                });

            const reservedBatches =
                await reserveInventoryForAllocation({
                    shgId: selectedCandidate.shg._id,
                    mfpProductId: buyerRequest.mfpProduct,
                    gradeId: buyerRequest.grade,
                    quantity: allocationQuantity,
                    quantityUnit: buyerRequest.quantityUnit,
                    allocationId,
                    performedBy,
                    session,
                });

            replacementAllocation.reservedBatches =
                reservedBatches;

            replacementAllocation.stockReserved = true;

            await replacementAllocation.save({ session });

            buyerRequest.status = "replacement_pending";
            await buyerRequest.save({ session });

            result = {
                replacementCreated: true,
                replacementAllocation,
                replacementQuantity: allocationQuantity,
                backupCandidates,
                message:
                    "Replacement allocation offer created successfully",
            };
        });

        return result;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    createReplacementForAllocation,
    getReplacementQuantityKg,
};
