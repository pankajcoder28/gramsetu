
const AppError = require("../shared/utils/AppError");

const errorMiddleware = (err, req, res, next) => {
    let error = err;

    if (err.name === "CastError") {
        error = new AppError("Invalid resource ID", 400);
    }

    if (err.code === 11000) {
        error = new AppError("Duplicate value already exists", 409);
    }

    if (err.name === "ValidationError") {
        error = new AppError(err.message, 400);
    }

    const statusCode = error.statusCode || 500;

    const message = error.isOperational
        ? error.message
        : "Internal server error";

    if (statusCode >= 500) {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === "development" && {
            stack: err.stack
        })
    });
};

module.exports = errorMiddleware;
