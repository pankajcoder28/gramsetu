
const express = require("express");
const cors = require("cors");

const AppError = require("./shared/utils/AppError");
const errorMiddleware = require("./middleware/errorMiddleware");

// Initialize Express application
const app = express();

// Import routes
const adminRoutes = require("./modules/admin/routes/adminRoutes");
const authRoutes = require("./modules/auth/routes/authRoutes");
const artisanRoutes = require("./modules/artisans/routes/artisanRoutes");
const shgRoutes = require("./modules/shgs/routes/shgRoutes");
const warehouseRoutes = require("./modules/warehouses/routes/warehouseRoutes");
const artisanProductRoutes = require(
    "./modules/artisans/routes/artisanProductRoutes"
);
const publicProductRoutes = require(
    "./modules/artisans/routes/publicProductRoutes"
);
const inventoryRoutes = require("./modules/inventory/routes/inventoryRoutes");
// Disable Express information header
app.disable("x-powered-by");

// Global middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/artisan/products", artisanProductRoutes);
app.use("/api/v1/products", publicProductRoutes);
app.use("/api/inventory", inventoryRoutes);
// Root endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GramSetu Backend is Running",
    });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GramSetu API is Healthy",
        timestamp: new Date().toISOString(),
    });
});

// Admin routes
app.use("/api/admin", adminRoutes);

// Authentication routes
app.use("/api/v1/auth", authRoutes);

// Artisan routes
app.use("/api/v1/artisans", artisanRoutes);

// SHG routes
app.use("/api/v1/shgs", shgRoutes);

// Warehouse routes
app.use("/api/v1/warehouses", warehouseRoutes);

// Handle undefined routes
app.use((req, res, next) => {
    next(
        new AppError(
            `Route not found: ${req.method} ${req.originalUrl}`,
            404
        )
    );
});

// Centralized error handler
app.use(errorMiddleware);

module.exports = app;
