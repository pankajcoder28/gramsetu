
const User = require("../../auth/models/userModel");

const Artisan = require("../../artisans/models/artisanModel");
const SHG = require("../../shgs/models/shgModel");
const Warehouse = require("../../warehouses/models/warehouseModel");

const ROLES = require("../../../shared/constants/roles");

const getDashboardStats = async () => {
    const [
        totalUsers,
        totalArtisans,
        totalSHGs,
        totalWarehouses,
        totalAdmins,
        usersByRole,
    ] = await Promise.all([
        User.countDocuments(),

        Artisan.countDocuments(),

        SHG.countDocuments(),

        Warehouse.countDocuments(),

        User.countDocuments({
            role: ROLES.ADMIN,
        }),

        User.aggregate([
            {
                $group: {
                    _id: "$role",
                    count: { $sum: 1 },
                },
            },
        ]),
    ]);

    return {
        users: {
            total: totalUsers,
            admins: totalAdmins,
            byRole: usersByRole,
        },

        organizations: {
            artisans: totalArtisans,
            shgs: totalSHGs,
            warehouses: totalWarehouses,
        },
    };
};

module.exports = {
    getDashboardStats,
};
