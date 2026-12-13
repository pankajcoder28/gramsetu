const crypto = require("crypto");
const mongoose = require("mongoose");

const ArtisanOrder = require("../models/artisanOrderModel");
const ArtisanProduct = require("../../artisans/models/artisanProductModel");
const PaymentTransaction = require("../../payments/models/paymentTransactionModel");
const AppError = require("../../../shared/utils/AppError");

const allowedOrderStatuses = [
    "pending_acceptance",
    "accepted",
    "rejected",
    "preparing",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
];

const createReference = (prefix) =>
    `${prefix}-${Date.now()}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

const validateDeliveryAddress = (address) => {
    const requiredFields = [
        "recipientName",
        "phone",
        "addressLine1",
        "city",
        "state",
        "pincode",
    ];

    if (!address || typeof address !== "object" || Array.isArray(address)) {
        throw new AppError("Delivery address is required.", 400);
    }

    for (const field of requiredFields) {
        if (typeof address[field] !== "string" || !address[field].trim()) {
            throw new AppError(`Delivery address ${field} is required.`, 400);
        }
    }

    return {
        recipientName: address.recipientName.trim(),
        phone: address.phone.trim(),
        addressLine1: address.addressLine1.trim(),
        addressLine2: address.addressLine2?.trim() || null,
        village: address.village?.trim() || null,
        city: address.city.trim(),
        district: address.district?.trim() || null,
        state: address.state.trim(),
        pincode: address.pincode.trim(),
    };
};

const normalizeItems = (items) => {
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
        throw new AppError("Select between 1 and 50 products to order.", 400);
    }

    const quantities = new Map();
    for (const item of items) {
        if (
            !item ||
            !mongoose.isValidObjectId(item.productId) ||
            !Number.isInteger(item.quantity) ||
            item.quantity < 1
        ) {
            throw new AppError("Each product needs a valid ID and quantity.", 400);
        }

        const productId = String(item.productId);
        quantities.set(productId, (quantities.get(productId) || 0) + item.quantity);
    }

    return [...quantities].map(([productId, quantity]) => ({
        productId,
        quantity,
    }));
};

const createArtisanOrders = async ({
    buyerId,
    items,
    deliveryAddress,
    paymentMethod = "cod",
}) => {
    if (!mongoose.isValidObjectId(buyerId)) {
        throw new AppError("Valid buyer ID is required.", 400);
    }

    if (paymentMethod !== "cod") {
        throw new AppError("Cash on delivery is the only available payment method.", 400);
    }

    const normalizedItems = normalizeItems(items);
    const normalizedAddress = validateDeliveryAddress(deliveryAddress);
    const checkoutReference = createReference("GS");
    const transactionReference = createReference("COD");
    const session = await mongoose.startSession();
    let checkout;

    try {
        await session.withTransaction(async () => {
            const productIds = normalizedItems.map((item) => item.productId);
            const products = await ArtisanProduct.find({
                _id: { $in: productIds },
                approvalStatus: "approved",
                isActive: true,
            }).session(session);
            const productsById = new Map(
                products.map((product) => [String(product._id), product]),
            );

            if (productsById.size !== normalizedItems.length) {
                throw new AppError(
                    "One or more products are no longer available for purchase.",
                    409,
                );
            }

            const orderItemsByArtisan = new Map();
            let checkoutTotal = 0;

            for (const item of normalizedItems) {
                const product = productsById.get(item.productId);
                const updatedProduct = await ArtisanProduct.findOneAndUpdate(
                    {
                        _id: product._id,
                        approvalStatus: "approved",
                        isActive: true,
                        availableQuantity: { $gte: item.quantity },
                    },
                    {
                        $inc: { availableQuantity: -item.quantity },
                    },
                    {
                        new: true,
                        runValidators: true,
                        session,
                    },
                );

                if (!updatedProduct) {
                    throw new AppError(
                        `${product.name} does not have enough stock for this order.`,
                        409,
                    );
                }

                const unitPrice = Number(product.price);
                const subtotal = Math.round(unitPrice * item.quantity * 100) / 100;
                const artisanId = String(product.artisan);
                const orderItem = {
                    product: product._id,
                    productName: product.name,
                    productImage: product.images?.[0]?.url || null,
                    quantity: item.quantity,
                    unitPrice,
                    subtotal,
                };
                const group = orderItemsByArtisan.get(artisanId) || {
                    artisan: product.artisan,
                    items: [],
                    subtotal: 0,
                    preparationTimeDays: 0,
                };

                group.items.push(orderItem);
                group.subtotal += subtotal;
                group.preparationTimeDays = Math.max(
                    group.preparationTimeDays,
                    product.makingDurationDays || 0,
                );
                orderItemsByArtisan.set(artisanId, group);
                checkoutTotal += subtotal;
            }

            const payment = new PaymentTransaction({
                transactionReference,
                buyer: buyerId,
                checkoutReference,
                amount: checkoutTotal,
                currency: "INR",
                paymentMethod: "cod",
                status: "pending",
                metadata: {
                    type: "artisan_order_checkout",
                    artisanOrderCount: orderItemsByArtisan.size,
                },
            });
            await payment.save({ session });

            const acceptanceDeadline = new Date(Date.now() + 72 * 60 * 60 * 1000);
            const orderDocuments = [...orderItemsByArtisan.values()].map((group) => ({
                orderNumber: createReference("ORD"),
                buyer: buyerId,
                artisan: group.artisan,
                checkoutReference,
                items: group.items,
                deliveryAddress: normalizedAddress,
                subtotal: Math.round(group.subtotal * 100) / 100,
                deliveryCharge: 0,
                totalAmount: Math.round(group.subtotal * 100) / 100,
                payment: payment._id,
                paymentStatus: "pending",
                orderStatus: "pending_acceptance",
                acceptanceDeadline,
                preparationTimeDays: group.preparationTimeDays,
            }));

            const orders = await ArtisanOrder.create(orderDocuments, { session });
            checkout = {
                checkoutReference,
                payment: {
                    transactionReference,
                    paymentMethod: "cod",
                    status: "pending",
                    amount: checkoutTotal,
                    currency: "INR",
                },
                orders,
            };
        });

        return checkout;
    } finally {
        await session.endSession();
    }
};

const getBuyerOrders = async ({
    buyerId,
    page = 1,
    limit = 20,
    status,
}) => {
    if (!mongoose.isValidObjectId(buyerId)) {
        throw new AppError("Invalid buyer ID.", 400);
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));
    const filter = { buyer: buyerId };

    if (status) {
        if (!allowedOrderStatuses.includes(status)) {
            throw new AppError("Invalid order status.", 400);
        }
        filter.orderStatus = status;
    }

    const [orders, totalOrders] = await Promise.all([
        ArtisanOrder.find(filter)
            .populate({
                path: "artisan",
                select: "craftCategory village district user",
                populate: { path: "user", select: "name" },
            })
            .populate("payment", "paymentMethod status transactionReference")
            .sort({ createdAt: -1 })
            .skip((currentPage - 1) * pageSize)
            .limit(pageSize)
            .lean(),
        ArtisanOrder.countDocuments(filter),
    ]);

    return {
        orders,
        pagination: {
            currentPage,
            pageSize,
            totalOrders,
            totalPages: Math.ceil(totalOrders / pageSize),
        },
    };
};

const getBuyerOrderById = async ({ buyerId, orderId }) => {
    if (
        !mongoose.isValidObjectId(buyerId) ||
        !mongoose.isValidObjectId(orderId)
    ) {
        throw new AppError("Invalid buyer or order ID.", 400);
    }

    const order = await ArtisanOrder.findOne({
        _id: orderId,
        buyer: buyerId,
    })
        .populate({
            path: "artisan",
            select: "craftCategory village district user",
            populate: { path: "user", select: "name" },
        })
        .populate("payment", "paymentMethod status transactionReference")
        .lean();

    if (!order) {
        throw new AppError("Order not found.", 404);
    }

    return order;
};

module.exports = {
    createArtisanOrders,
    getBuyerOrders,
    getBuyerOrderById,
};
