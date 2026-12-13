
const mongoose = require("mongoose");
const crypto = require("crypto");

const MFPBuyerRequest = require("../models/mfpBuyerRequestModel");
const MFPProduct = require("../../mfp/models/mfpProductModel");
const MFPGrade = require("../../mfp/models/mfpGradeModel");

const AppError = require("../../../shared/utils/AppError");

const VALID_UNITS = ["kg", "quintal", "tonne"];

const generateRequestNumber = () => {
    return `MFP-REQ-${Date.now()}-${crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase()}`;
};

const getMFPOrderProducts = async () =>
    MFPProduct.find({ isActive: true })
        .select("name code description standardUnit")
        .sort({ name: 1 })
        .lean();

const getMFPOrderProductGrades = async (productId) => {
    if (!mongoose.isValidObjectId(productId)) {
        throw new AppError("Invalid MFP product ID", 400);
    }

    const productExists = await MFPProduct.exists({
        _id: productId,
        isActive: true,
    });

    if (!productExists) {
        throw new AppError("MFP product not found", 404);
    }

    return MFPGrade.find({
        mfpProduct: productId,
        isActive: true,
    })
        .select("name code description qualityParameters")
        .sort({ name: 1 })
        .lean();
};

const validateDeliveryLocation = (location) => {
    if (!location || typeof location !== "object") {
        throw new AppError("Delivery location is required", 400);
    }

    const requiredFields = [
        "addressLine1",
        "district",
        "state",
        "pincode",
    ];

    for (const field of requiredFields) {
        if (
            typeof location[field] !== "string" ||
            !location[field].trim()
        ) {
            throw new AppError(
                `Delivery location ${field} is required`,
                400
            );
        }
    }
};

const createBuyerRequest = async ({
    buyerId,
    mfpProductId,
    gradeId,
    requestedQuantity,
    quantityUnit,
    deliveryLocation,
    notes = "",
}) => {
    if (!mongoose.Types.ObjectId.isValid(buyerId)) {
        throw new AppError("Invalid buyer ID", 400);
    }

    if (
        !mongoose.Types.ObjectId.isValid(mfpProductId) ||
        !mongoose.Types.ObjectId.isValid(gradeId)
    ) {
        throw new AppError("Invalid MFP product or grade ID", 400);
    }

    const quantity = Number(requestedQuantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new AppError(
            "Requested quantity must be greater than zero",
            400
        );
    }

    if (!VALID_UNITS.includes(quantityUnit)) {
        throw new AppError(
            "Invalid quantity unit. Use kg, quintal or tonne",
            400
        );
    }

    validateDeliveryLocation(deliveryLocation);

    const [product, grade] = await Promise.all([
        MFPProduct.findOne({
            _id: mfpProductId,
            isActive: true,
        }).lean(),

        MFPGrade.findOne({
            _id: gradeId,
            mfpProduct: mfpProductId,
            isActive: true,
        }).lean(),
    ]);

    if (!product) {
        throw new AppError(
            "MFP product not found or inactive",
            404
        );
    }

    if (!grade) {
        throw new AppError(
            "Grade does not belong to the selected MFP product or is inactive",
            400
        );
    }

    const request = await MFPBuyerRequest.create({
        requestNumber: generateRequestNumber(),
        buyer: buyerId,
        mfpProduct: product._id,
        mfpType: product.name,
        requestedQuantity: quantity,
        quantityUnit,
        grade: grade._id,
        deliveryLocation: {
            addressLine1: deliveryLocation.addressLine1.trim(),
            addressLine2: deliveryLocation.addressLine2?.trim() || "",
            village: deliveryLocation.village?.trim() || "",
            district: deliveryLocation.district.trim(),
            state: deliveryLocation.state.trim(),
            pincode: deliveryLocation.pincode.trim(),
        },
        status: "submitted",
        totalAllocatedQuantity: 0,
        totalAcceptedQuantity: 0,
        totalRejectedQuantity: 0,
        remainingQuantity: quantity,
        notes: typeof notes === "string" ? notes.trim() : "",
    });

    return request;
};

const getBuyerRequests = async ({
    buyerId,
    page = 1,
    limit = 10,
    status,
}) => {
    if (!mongoose.Types.ObjectId.isValid(buyerId)) {
        throw new AppError("Invalid buyer ID", 400);
    }

    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(
        Math.max(Number(limit) || 10, 1),
        100
    );

    const filter = {
        buyer: buyerId,
    };

    if (status) {
        filter.status = status;
    }

    const [requests, total] = await Promise.all([
        MFPBuyerRequest.find(filter)
            .populate("mfpProduct", "name code")
            .populate("grade", "name code")
            .sort({ createdAt: -1 })
            .skip((safePage - 1) * safeLimit)
            .limit(safeLimit)
            .lean(),

        MFPBuyerRequest.countDocuments(filter),
    ]);

    return {
        requests,
        pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
        },
    };
};

const getAllBuyerRequests = async ({
    page = 1,
    limit = 20,
    status,
}) => {
    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(
        Math.max(Number(limit) || 20, 1),
        100
    );

    const filter = {};

    if (status) {
        filter.status = status;
    }

    const [requests, total] = await Promise.all([
        MFPBuyerRequest.find(filter)
            .populate("buyer", "name phone email")
            .populate("mfpProduct", "name code")
            .populate("grade", "name code")
            .sort({ createdAt: -1 })
            .skip((safePage - 1) * safeLimit)
            .limit(safeLimit)
            .lean(),

        MFPBuyerRequest.countDocuments(filter),
    ]);

    return {
        requests,
        pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
        },
    };
};

const getBuyerRequestById = async ({
    buyerRequestId,
    buyerId,
}) => {
    if (
        !mongoose.Types.ObjectId.isValid(buyerRequestId) ||
        !mongoose.Types.ObjectId.isValid(buyerId)
    ) {
        throw new AppError(
            "Invalid buyer request or buyer ID",
            400
        );
    }

    const request = await MFPBuyerRequest.findOne({
        _id: buyerRequestId,
        buyer: buyerId,
    })
        .populate("mfpProduct", "name code description")
        .populate("grade", "name code description")
        .lean();

    if (!request) {
        throw new AppError("MFP buyer request not found", 404);
    }

    return request;
};

module.exports = {
    getMFPOrderProducts,
    getMFPOrderProductGrades,
    createBuyerRequest,
    getBuyerRequests,
    getAllBuyerRequests,
    getBuyerRequestById,
};
