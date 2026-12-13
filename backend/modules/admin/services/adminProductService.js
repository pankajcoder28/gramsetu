const ArtisanProduct = require(
    "../../artisans/models/artisanProductModel"
);
const AppError = require("../../../shared/utils/AppError");

const getProducts = async ({ status, page = 1, limit = 10 }) => {
    const query = {};

    if (status) {
        query.approvalStatus = status;
    }

    const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(
        100,
        Math.max(parseInt(limit, 10) || 10, 1)
    );

    const [products, total] = await Promise.all([
        ArtisanProduct.find(query)
            .populate({
                path: "artisan",
                select: "craftCategory village district user",
                populate: {
                    path: "user",
                    select: "name email",
                },
            })
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * pageSize)
            .limit(pageSize),
        ArtisanProduct.countDocuments(query),
    ]);

    return {
        products,
        pagination: {
            page: pageNumber,
            limit: pageSize,
            total,
            totalPages: Math.ceil(total / pageSize),
        },
    };
};

const reviewProduct = async (
    productId,
    status,
    remarks,
    reviewedBy
) => {
    if (!["approved", "rejected"].includes(status)) {
        throw new AppError(
            "Product status must be approved or rejected",
            400
        );
    }

    const product = await ArtisanProduct.findById(productId);

    if (!product) {
        throw new AppError("Product not found", 404);
    }

    if (product.approvalStatus !== "pending") {
        throw new AppError(
            "Only pending products can be reviewed",
            400
        );
    }

    if (status === "rejected" && !remarks?.trim()) {
        throw new AppError(
            "A remark is required when rejecting a product",
            400
        );
    }

    product.approvalStatus = status;
    product.adminRemarks = remarks?.trim() || null;
    product.reviewedBy = reviewedBy;
    product.reviewedAt = new Date();

    await product.save();

    return product;
};

module.exports = {
    getProducts,
    reviewProduct,
};
