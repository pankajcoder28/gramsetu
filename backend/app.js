
const express = require("express");
const cors = require("cors");

const AppError = require("./shared/utils/AppError");
const errorMiddleware = require("./middleware/errorMiddleware");
const adminRoutes = require("./modules/admin/routes/adminRoutes");

// Import routes
const authRoutes = require("./modules/auth/routes/authRoutes");
const artisanRoutes = require("./modules/artisans/routes/artisanRoutes");

const app = express();

// Hide Express information
app.disable("x-powered-by");

// Global middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/admin", adminRoutes);

// Root endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GramSetu Backend is Running"
    });
});

// API health endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GramSetu API is Healthy",
        timestamp: new Date().toISOString()
    });
});

// Authentication routes
app.use("/api/v1/auth", authRoutes);

// Artisan routes
app.use("/api/v1/artisans", artisanRoutes);

// Handle undefined routes
app.use((req, res, next) => {
    next(
        new AppError(
            `Route not found: ${req.method} ${req.originalUrl}`,
            404
        )
    );
});

// Centralized error handler (must be last)
app.use(errorMiddleware);

module.exports = app;
