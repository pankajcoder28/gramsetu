
const mongoose = require("mongoose");
const crypto = require("crypto");

const ArtisanOrder = require("../models/artisanOrderModel");
const ArtisanProduct = require("../../artisans/models/artisanProductModel");
const Artisan = require("../../artisans/models/artisanModel");
const User = require("../../auth/models/userModel");
const PaymentTransaction = require("../../payments/models/paymentTransactionModel");

const ROLES = require("../../../shared/constants/roles");

const ACCEPTANCE_WINDOW_HOURS = 72;

const getError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const generateReference = (prefix) => {
    return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
};

const addDays = (date, days) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

const normalizeItems = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
        throw getError("At least one product is required");
    }

    const quantities = new Map();

    for (const item of items) {
        if (
            !item.productId ||
            !mongoose.isValidObjectId(item.productId)
        ) {
            throw getError("A valid product ID is required");
        }

        const quantity = Number(item.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
            throw getError("Product quantity must be a positive whole number");
        }

        const productId = String(item.productId);

        quantities.set(
            productId,
            (quantities.get(productId) || 0) + quantity
        );
    }

    return Array.from(quantities, ([productId, quantity]) => ({
        productId,
        quantity,
    }));
};

const validateDeliveryAddress = (address) => {
    const requiredFields = [
        "recipientName",
        "phone",
        "addressLine1",
        "city",
        "state",
        "pincode",
    ];

    if (!address || typeof address !== "object") {
        throw getError("Delivery address is required");
    }

    for (const field of requiredFields) {
        if (
            typeof address[field] !== "string" ||
            !address[field].trim()
        ) {
            throw getError(`Delivery address ${field} is required`);
        }
    }

    return {
        recipientName: address.recipientName.trim(),
        phone: address.phone.trim(),
        addressLine1: address.addressLine1.trim(),
        addressLine2: address.addressLine2?.trim() || undefined,
        village: address.village?.trim() || undefined,
        city: address.city.trim(),
        district: address.district?.trim() || undefined,
        state: address.state.trim(),
        pincode: address.pincode.trim(),
    };
};

/**
 * Creates artisan-specific orders for a successfully paid buyer checkout.
 *
 * Expected input:
 * {
 *   buyerId,
 *   items: [{ productId, quantity }],
 *   deliveryAddress,
 *   paymentTransactionId
 * }
 *
 * The payment must already be verified as paid.
 */
const createArtisanOrders = async ({
    buyerId,
    items,
    deliveryAddress,
    paymentTransactionId,
}) => {
    if (!mongoose.isValidObjectId(buyerId)) {
        throw getError("Valid buyer ID is required");
    }

    if (!mongoose.isValidObjectId(paymentTransactionId)) {
        throw getError("Valid payment transaction ID is required");
    }

    const normalizedItems = normalizeItems(items);
    const address = validateDeliveryAddress(deliveryAddress);

    const session = await mongoose.startSession();

    let createdOrders = [];

    try {
        await session.withTransaction(async () => {
            const buyer = await User.findOne({
                _id: buyerId,
                role: ROLES.BUYER,
                isActive: true,
            }).session(session);

            if (!buyer) {
                throw getError("Active buyer account not found", 404);
            }

            const payment = await PaymentTransaction.findOne({
                _id: paymentTransactionId,
                buyer: buyerId,
                status: "paid",
            }).session(session);

            if (!payment) {
                throw getError(
                    "A verified successful payment is required before creating orders",
                    400
                );
            }

            if (
                !payment.checkoutReference &&
                payment.metadata?.checkoutReference
            ) {
                // The payment may carry the checkout reference in metadata.
            }

            const productIds = normalizedItems.map(
                (item) => item.productId
            );

            const products = await ArtisanProduct.find({
                _id: { $in: productIds },
                approvalStatus: "approved",
                isActive: true,
            }).session(session);

            if (products.length !== productIds.length) {
                throw getError(
                    "One or more products are unavailable or not approved",
                    404
                );
            }

            const productMap = new Map(
                products.map((product) => [
                    String(product._id),
                    product,
                ])
            );

            const artisanIds = [
                ...new Set(
                    products.map((product) => String(product.artisan))
                ),
            ];

            const artisans = await Artisan.find({
                _id: { $in: artisanIds },
                verificationStatus: "approved",
            }).session(session);

            if (artisans.length !== artisanIds.length) {
                throw getError(
                    "One or more product sellers are not verified",
                    400
                );
            }

            const artisanMap = new Map(
                artisans.map((artisan) => [
                    String(artisan._id),
                    artisan,
                ])
            );

            const groupedOrders = new Map();

            let checkoutSubtotal = 0;

            for (const item of normalizedItems) {
                const product = productMap.get(item.productId);

                if (!product) {
                    throw getError("Product not found", 404);
                }

                const artisanId = String(product.artisan);

                if (!artisanMap.has(artisanId)) {
                    throw getError("Verified artisan not found", 404);
                }

                // Reserve stock atomically inside the transaction.
                const reservedProduct = await ArtisanProduct.findOneAndUpdate(
                    {
                        _id: product._id,
                        approvalStatus: "approved",
                        isActive: true,
                        availableQuantity: { $gte: item.quantity },
                    },
                    {
                        $inc: {
                            availableQuantity: -item.quantity,
                        },
                    },
                    {
                        new: true,
                        session,
                    }
                );

                if (!reservedProduct) {
                    throw getError(
                        `Insufficient stock for ${product.name}`,
                        409
                    );
                }

                const unitPrice = product.price;
                const subtotal = unitPrice * item.quantity;

                checkoutSubtotal += subtotal;

                const orderItem = {
                    product: product._id,
                    productName: product.name,
                    productImage: product.images?.[0]?.url || null,
                    quantity: item.quantity,
                    unitPrice,
                    subtotal,
                };

                if (!groupedOrders.has(artisanId)) {
                    groupedOrders.set(artisanId, {
                        artisan: product.artisan,
                        items: [],
                        subtotal: 0,
                        preparationTimeDays: 0,
                    });
                }

                const group = groupedOrders.get(artisanId);

                group.items.push(orderItem);
                group.subtotal += subtotal;

                // Products from one artisan can be prepared simultaneously.
                group.preparationTimeDays = Math.max(
                    group.preparationTimeDays,
                    product.makingDurationDays
                );
            }

            // This implementation assumes no delivery charge is collected
            // separately. The payment must equal the product subtotal.
            if (Math.abs(payment.amount - checkoutSubtotal) > 0.01) {
                throw getError(
                    "Payment amount does not match the checkout total",
                    400
                );
            }

            const checkoutReference =
                payment.checkoutReference ||
                generateReference("CHK");

            const now = new Date();

            const acceptanceDeadline = new Date(
                now.getTime() +
                ACCEPTANCE_WINDOW_HOURS * 60 * 60 * 1000
            );

            const configuredBuffer = Number(
                process.env.ARTISAN_ORDER_BUFFER_DAYS || 0
            );

            if (
                !Number.isInteger(configuredBuffer) ||
                configuredBuffer < 0
            ) {
                throw getError(
                    "ARTISAN_ORDER_BUFFER_DAYS must be a non-negative whole number",
                    500
                );
            }

            const orderDocuments = [];

            for (const group of groupedOrders.values()) {
                orderDocuments.push({
                    orderNumber: generateReference("AORD"),
                    buyer: buyer._id,
                    artisan: group.artisan,
                    checkoutReference,
                    items: group.items,
                    deliveryAddress: address,
                    subtotal: group.subtotal,
                    deliveryCharge: 0,
                    totalAmount: group.subtotal,
                    payment: payment._id,
                    paymentStatus: "paid",
                    orderStatus: "pending_acceptance",
                    acceptanceDeadline,
                    preparationTimeDays: group.preparationTimeDays,
                    bufferTimeDays: configuredBuffer,
                    pickupDate: null,
                });
            }

            createdOrders = await ArtisanOrder.create(
                orderDocuments,
                { session }
            );

            // Attach the checkout reference to the payment if it was absent.
            if (!payment.checkoutReference) {
                payment.checkoutReference = checkoutReference;
                await payment.save({ session });
            }
        });

        return {
            checkoutReference: createdOrders[0]?.checkoutReference || null,
            totalOrders: createdOrders.length,
            orders: createdOrders,
        };
    } catch (error) {
        throw error;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    createArtisanOrders,
};
