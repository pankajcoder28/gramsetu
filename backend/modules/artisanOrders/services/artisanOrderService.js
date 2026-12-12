
const getArtisanProfile = async (artisanUserId) => {
    if (!mongoose.isValidObjectId(artisanUserId)) {
        throw getError("Valid artisan user ID is required");
    }

    const artisan = await Artisan.findOne({
        user: artisanUserId,
        verificationStatus: "approved",
    });

    if (!artisan) {
        throw getError("Approved artisan profile not found", 404);
    }

    return artisan;
};

// Get incoming orders assigned to the logged-in artisan.
const getArtisanOrders = async ({
    artisanUserId,
    page = 1,
    limit = 10,
    status,
}) => {
    const artisan = await getArtisanProfile(artisanUserId);

    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    const currentPage =
        Number.isInteger(parsedPage) && parsedPage > 0
            ? parsedPage
            : 1;

    const pageSize =
        Number.isInteger(parsedLimit) && parsedLimit > 0
            ? Math.min(parsedLimit, 50)
            : 10;

    const filter = {
        artisan: artisan._id,
    };

    if (status) {
        const allowedStatuses = [
            "pending_acceptance",
            "accepted",
            "rejected",
            "preparing",
            "packed",
            "shipped",
            "delivered",
            "cancelled",
        ];

        if (!allowedStatuses.includes(status)) {
            throw getError("Invalid order status");
        }

        filter.orderStatus = status;
    }

    const [orders, totalOrders] = await Promise.all([
        ArtisanOrder.find(filter)
            .populate({
                path: "buyer",
                select: "name phone email",
            })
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

// Get one order's details, only if it belongs to this artisan.
const getArtisanOrderById = async ({
    artisanUserId,
    orderId,
}) => {
    if (!mongoose.isValidObjectId(orderId)) {
        throw getError("Valid order ID is required");
    }

    const artisan = await getArtisanProfile(artisanUserId);

    const order = await ArtisanOrder.findOne({
        _id: orderId,
        artisan: artisan._id,
    })
        .populate({
            path: "buyer",
            select: "name phone email",
        })
        .populate({
            path: "payment",
            select: "transactionReference amount currency status paidAt",
        })
        .lean();

    if (!order) {
        throw getError("Order not found", 404);
    }

    return order;
};

module.exports = {
    createArtisanOrders,
    getArtisanOrders,
    getArtisanOrderById,
};