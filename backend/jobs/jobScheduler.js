
const runArtisanOrderDeadlineJob = require("./artisanOrderDeadlineJob");

const DEFAULT_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

let schedulerStarted = false;
let deadlineJobRunning = false;
let deadlineJobInterval = null;

const runDeadlineJobSafely = async () => {
    if (deadlineJobRunning) {
        console.log(
            "[Job Scheduler] Previous artisan deadline job is still running. Skipping."
        );
        return;
    }

    deadlineJobRunning = true;

    try {
        await runArtisanOrderDeadlineJob();
    } catch (error) {
        console.error(
            "[Job Scheduler] Artisan deadline job error:",
            error.message
        );
    } finally {
        deadlineJobRunning = false;
    }
};

const startJobScheduler = () => {
    if (schedulerStarted) {
        console.log("[Job Scheduler] Already started.");
        return;
    }

    const configuredInterval = Number(
        process.env.ARTISAN_ORDER_DEADLINE_INTERVAL_MS ||
        DEFAULT_INTERVAL_MS
    );

    if (
        !Number.isInteger(configuredInterval) ||
        configuredInterval < 1000
    ) {
        throw new Error(
            "ARTISAN_ORDER_DEADLINE_INTERVAL_MS must be at least 1000 milliseconds."
        );
    }

    schedulerStarted = true;

    console.log("[Job Scheduler] Started.");

    // Run once immediately after server startup.
    runDeadlineJobSafely();

    // Continue checking for expired orders periodically.
    deadlineJobInterval = setInterval(
        runDeadlineJobSafely,
        configuredInterval
    );
};

const stopJobScheduler = () => {
    if (deadlineJobInterval) {
        clearInterval(deadlineJobInterval);
        deadlineJobInterval = null;
    }

    schedulerStarted = false;

    console.log("[Job Scheduler] Stopped.");
};

module.exports = {
    startJobScheduler,
    stopJobScheduler,
};
