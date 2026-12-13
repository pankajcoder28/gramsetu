
const crypto = require("crypto");
const mongoose = require("mongoose");

const Artisan = require("../models/artisanModel");
const ArtisanProduct = require("../models/artisanProductModel");

const {
    uploadFile,
    deleteFile,
} = require("../../../shared/services/fileStorageService");

const AppError = require("../../../shared/utils/AppError");

const MAX_IMAGES = 5;

// ==========================================
// HELPERS
// ==========================================

const checkArtisan = async (userId) => {
    const artisan = await Artisan.findOne({ user: userId });

    if (!artisan) {
        throw new AppError("Artisan profile not found", 404);
    }

    if (artisan.verificationStatus !== "approved") {
        throw new AppError(
            "Your artisan account must be approved before managing products",
            403
        );
    }

    return artisan;
};

const parseJsonField = (value, fieldName, defaultValue) => {
    if (value === undefined || value === null || value === "") {
        return defaultValue;
    }

    if (typeof value !== "string") {
        return value;
    }

    try {
        return JSON.parse(value);
    } catch {
        throw new AppError(
            `${fieldName} must contain valid JSON`,
            400
        );
    }
};

const generateSKU = () => {
    return `GRM-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
};

const uploadProductImages = async (files = []) => {
    if (files.length > MAX_IMAGES) {
        throw new AppError("Maximum 5 images are allowed", 400);
    }

    const uploadedImages = [];

    try {
        for (const file of files) {
            const result = await uploadFile(
                file,
                "/gramsetu/artisan-products"
            );

            uploadedImages.push({
                fileId: result.fileId,
                url: result.url,
                filePath: result.filePath,
                originalName: result.originalName,
            });
        }

        return uploadedImages;
    } catch (error) {
        await Promise.allSettled(
            uploadedImages.map((image) =>
                deleteFile(image.fileId)
            )
        );

        throw error;
    }
};

const deleteProductImages = async (images = []) => {
    await Promise.allSettled(
        images.map((image) => deleteFile(image.fileId))
    );
};

// ==========================================
// CREATE PRODUCT
// ==========================================

const createProduct = async (userId, data, files = []) => {
    const artisan = await checkArtisan(userId);

    if (!files || files.length === 0) {
        throw new AppError(
            "At least one product image is required",
            400
        );
    }

    const materials = parseJsonField(
        data.materials,
        "Materials",
        []
    );

    const dimensions = parseJsonField(
        data.dimensions,
        "Dimensions",
        {}
    );

    const weight = parseJsonField(
        data.weight,
        "Weight",
        {}
    );

    const images = await uploadProductImages(files);

    try {
        const product = await ArtisanProduct.create({
            artisan: artisan._id,
            sku: generateSKU(),
            name: data.name,
            description: data.description,
            category: data.category,
            price: Number(data.price),
            availableQuantity: Number(data.availableQuantity),
            makingDurationDays: Number(data.makingDurationDays),
            materials,
            dimensions,
            weight,
            images,
            approvalStatus: "draft",
        });

        return product;
    } catch (error) {
        await deleteProductImages(images);
        throw error;
    }
};

// ==========================================
// GET ARTISAN PRODUCTS
// ==========================================

const getMyProducts = async (userId) => {
    const artisan = await checkArtisan(userId);

    return ArtisanProduct.find({
        artisan: artisan._id,
        isActive: true,
    }).sort({ createdAt: -1 });
};

const getApprovedProducts = async () => {
    return ArtisanProduct.find({
        approvalStatus: "approved",
        isActive: true,
    })
        .select("name description category price availableQuantity images createdAt")
        .sort({ createdAt: -1 });
};

const getApprovedProductById = async (productId) => {
    if (!mongoose.isValidObjectId(productId)) {
        throw new AppError("Product not found.", 404);
    }

    const product = await ArtisanProduct.findOne({
        _id: productId,
        approvalStatus: "approved",
        isActive: true,
    }).populate({
        path: "artisan",
        select: "craftCategory village district user",
        populate: {
            path: "user",
            select: "name",
        },
    });

    if (!product) {
        throw new AppError("Product not found.", 404);
    }

    return product;
};

// ==========================================
// GET SINGLE PRODUCT
// ==========================================

const getProductById = async (userId, productId) => {
    const artisan = await checkArtisan(userId);

    const product = await ArtisanProduct.findOne({
        _id: productId,
        artisan: artisan._id,
    });

    if (!product) {
        throw new AppError("Product not found", 404);
    }

    return product;
};

// ==========================================
// UPDATE PRODUCT
// ==========================================

const updateProduct = async (
    userId,
    productId,
    data,
    files = []
) => {
    const artisan = await checkArtisan(userId);

    const product = await ArtisanProduct.findOne({
        _id: productId,
        artisan: artisan._id,
    });

    if (!product) {
        throw new AppError("Product not found", 404);
    }

    if (product.approvalStatus === "pending") {
        throw new AppError(
            "Pending products cannot be edited",
            400
        );
    }

    const allowedFields = [
        "name",
        "description",
        "category",
    ];

    let requiresReapproval = false;

    for (const field of allowedFields) {
        if (data[field] !== undefined) {
            product[field] = data[field];
            requiresReapproval = true;
        }
    }

    if (data.price !== undefined) {
        product.price = Number(data.price);
        requiresReapproval = true;
    }

    if (data.availableQuantity !== undefined) {
        product.availableQuantity = Number(
            data.availableQuantity
        );
    }

    if (data.makingDurationDays !== undefined) {
        product.makingDurationDays = Number(
            data.makingDurationDays
        );
        requiresReapproval = true;
    }

    if (data.materials !== undefined) {
        product.materials = parseJsonField(
            data.materials,
            "Materials",
            []
        );
        requiresReapproval = true;
    }

    if (data.dimensions !== undefined) {
        product.dimensions = parseJsonField(
            data.dimensions,
            "Dimensions",
            {}
        );
        requiresReapproval = true;
    }

    if (data.weight !== undefined) {
        product.weight = parseJsonField(
            data.weight,
            "Weight",
            {}
        );
        requiresReapproval = true;
    }

    let newImages = [];

    if (files.length > 0) {
        if (product.images.length + files.length > MAX_IMAGES) {
            throw new AppError(
                "Maximum 5 product images are allowed",
                400
            );
        }

        newImages = await uploadProductImages(files);

        product.images.push(...newImages);
        requiresReapproval = true;
    }

    // Changes to approved product details require fresh admin approval.
    if (
        requiresReapproval &&
        product.approvalStatus === "approved"
    ) {
        product.approvalStatus = "draft";
        product.adminRemarks = null;
        product.reviewedBy = null;
        product.reviewedAt = null;
    }

    // Rejected products return to draft after editing.
    if (product.approvalStatus === "rejected") {
        product.approvalStatus = "draft";
        product.adminRemarks = null;
        product.reviewedBy = null;
        product.reviewedAt = null;
    }

    try {
        await product.save();
    } catch (error) {
        await deleteProductImages(newImages);
        throw error;
    }

    return product;
};

// ==========================================
// DELETE PRODUCT
// ==========================================

const deleteProduct = async (userId, productId) => {
    const artisan = await checkArtisan(userId);

    const product = await ArtisanProduct.findOne({
        _id: productId,
        artisan: artisan._id,
    });

    if (!product) {
        throw new AppError("Product not found", 404);
    }

    if (product.approvalStatus === "pending") {
        throw new AppError(
            "Pending products cannot be deleted",
            400
        );
    }

    await ArtisanProduct.deleteOne({
        _id: product._id,
    });

    await deleteProductImages(product.images);

    return true;
};

// ==========================================
// SUBMIT PRODUCT FOR ADMIN APPROVAL
// ==========================================

const submitProduct = async (userId, productId) => {
    const artisan = await checkArtisan(userId);

    const product = await ArtisanProduct.findOne({
        _id: productId,
        artisan: artisan._id,
    });

    if (!product) {
        throw new AppError("Product not found", 404);
    }

    if (!["draft", "rejected"].includes(product.approvalStatus)) {
        throw new AppError(
            "This product cannot be submitted",
            400
        );
    }

    if (!product.images.length) {
        throw new AppError(
            "At least one product image is required",
            400
        );
    }

    product.approvalStatus = "pending";
    product.adminRemarks = null;
    product.reviewedBy = null;
    product.reviewedAt = null;

    await product.save();

    return product;
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    createProduct,
    getMyProducts,
    getApprovedProducts,
    getApprovedProductById,
    getProductById,
    updateProduct,
    deleteProduct,
    submitProduct,
};
