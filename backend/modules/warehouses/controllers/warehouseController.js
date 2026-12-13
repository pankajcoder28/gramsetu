
const catchAsync = require("../../../shared/utils/catchAsync");
const { sendSuccess } = require("../../../shared/utils/responseHandler");
const warehouseService = require("../services/warehouseService");

exports.getNearbyWarehouses = catchAsync(async (req, res) => {
    const warehouses = await warehouseService.getNearbyWarehouses(
        req.query.longitude,
        req.query.latitude
    );

    return sendSuccess(
        res,
        "Nearby approved warehouses fetched successfully.",
        {
            radiusKm: 20,
            count: warehouses.length,
            warehouses,
        }
    );
});

exports.createProfile = catchAsync(async (req, res) => {
    const warehouse = await warehouseService.createProfile(
        req.user._id,
        req.body,
        req.user.name
    );

    return sendSuccess(
        res,
        "Warehouse profile created successfully.",
        warehouse,
        201
    );
});

exports.getMyProfile = catchAsync(async (req, res) => {
    const warehouse = await warehouseService.getMyProfile(req.user._id);

    return sendSuccess(
        res,
        "Warehouse profile fetched successfully.",
        warehouse
    );
});

exports.updateProfile = catchAsync(async (req, res) => {
    const warehouse = await warehouseService.updateProfile(
        req.user._id,
        req.body
    );

    return sendSuccess(
        res,
        "Warehouse profile updated successfully.",
        warehouse
    );
});

exports.submitApplication = catchAsync(async (req, res) => {
    const warehouse = await warehouseService.submitApplication(
        req.user._id
    );

    return sendSuccess(
        res,
        "Warehouse application submitted successfully.",
        warehouse
    );
});

exports.getMyApplication = catchAsync(async (req, res) => {
    const warehouse = await warehouseService.getMyProfile(req.user._id);

    return sendSuccess(
        res,
        "Warehouse application status fetched successfully.",
        {
            verificationStatus: warehouse.verificationStatus,
            latestAdminRemarks: warehouse.latestAdminRemarks,
            reviewedAt: warehouse.reviewedAt,
            verifiedAt: warehouse.verifiedAt,
            applicationHistory: warehouse.applicationHistory,
        }
    );
});
