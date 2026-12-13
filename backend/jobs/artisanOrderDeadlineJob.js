
const {
    processExpiredOrders,
} = require("../modules/artisanOrders/services/orderDeadlineService");

const runArtisanOrderDeadlineJob = async () => {
    try {
        const result = await processExpiredOrders();

        console.log(
            `[Artisan Order Deadline Job] Checked: ${result.checkedCount}, ` +
            `Cancelled: ${result.cancelledCount}, ` +
            `Skipped: ${result.skippedCount}`
        );

        return result;
    } catch (error) {
        console.error(
            "[Artisan Order Deadline Job] Failed:",
            error.message
        );

        throw error;
    }
};

module.exports = runArtisanOrderDeadlineJob;
