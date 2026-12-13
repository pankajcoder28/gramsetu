
const express = require("express");
const cors = require("cors");

const AppError = require("./shared/utils/AppError");
const errorMiddleware = require("./middleware/errorMiddleware");

// ==========================================
// INITIALIZE EXPRESS
// ==========================================

const app = express();

app.disable("x-powered-by");

// ==========================================
// IMPORT ROUTES
// ==========================================

const adminRoutes = require("./modules/admin/routes/adminRoutes");
const authRoutes = require("./modules/auth/routes/authRoutes");

const artisanRoutes = require("./modules/artisans/routes/artisanRoutes");
const artisanProductRoutes = require(
    "./modules/artisans/routes/artisanProductRoutes"
);
const publicProductRoutes = require(
    "./modules/artisans/routes/publicProductRoutes"
);

const shgRoutes = require("./modules/shgs/routes/shgRoutes");
const warehouseRoutes = require("./modules/warehouses/routes/warehouseRoutes");

const inventoryRoutes = require("./modules/inventory/routes/inventoryRoutes");
const artisanOrderRoutes = require(
    "./modules/artisanOrders/routes/artisanOrderRoutes"
);

// MFP Buyer Request
const mfpBuyerRequestRoutes = require(
    "./modules/mfpOrders/routes/mfpBuyerRequestRoutes"
);

// MFP Allocation and SHG Fulfilment
const allocationRoutes = require(
    "./modules/mfpOrders/routes/allocationRoutes"
);

// MFP Aggregation
const aggregationRoutes = require(
    "./modules/mfpOrders/routes/aggregationRoutes"
);

// Consolidated MFP Orders
const mfpOrderRoutes = require(
    "./modules/mfpOrders/routes/mfpOrderRoutes"
);

// ==========================================
// CORS CONFIGURATION
// ==========================================

const corsOptions = {
    origin: process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",").map(url => url.trim())
        : true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
};

// ==========================================
// GLOBAL MIDDLEWARE
// ==========================================

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// ROOT AND HEALTH CHECK
// ==========================================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GramSetu Backend is Running",
    });
});

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GramSetu API is Healthy",
        timestamp: new Date().toISOString(),
    });
});

// ==========================================
// ADMIN ROUTES
// ==========================================

app.use("/api/admin", adminRoutes);

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

app.use("/api/v1/auth", authRoutes);

// ==========================================
// ARTISAN ROUTES
// ==========================================

app.use("/api/v1/artisans", artisanRoutes);

app.use("/api/v1/products", publicProductRoutes);
app.use("/api/artisan/products", artisanProductRoutes);
app.use("/api/v1/artisan-orders", artisanOrderRoutes);

// ==========================================
// SHG ROUTES
// ==========================================

app.use("/api/v1/shgs", shgRoutes);

// ==========================================
// WAREHOUSE ROUTES
// ==========================================

app.use("/api/v1/warehouses", warehouseRoutes);

// ==========================================
// INVENTORY ROUTES
// ==========================================

app.use("/api/inventory", inventoryRoutes);

// ==========================================
// MFP BULK ORDER ROUTES
// ==========================================

// Buyer: create and view MFP requests.
app.use(
    "/api/v1/mfp-orders/buyer-requests",
    mfpBuyerRequestRoutes
);

// Admin: allocate requests.
// SHG: accept/reject allocations and manage fulfilments.
app.use(
    "/api/v1/mfp-orders/allocations",
    allocationRoutes
);

// Admin: aggregate accepted SHG fulfilments.
app.use(
    "/api/v1/mfp-orders/aggregation",
    aggregationRoutes
);

// Buyer and admin: view consolidated MFP orders.
app.use(
    "/api/v1/mfp-orders",
    mfpOrderRoutes
);

// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res, next) => {
    next(
        new AppError(
            `Route not found: ${req.method} ${req.originalUrl}`,
            404
        )
    );
});

// ==========================================
// CENTRALIZED ERROR HANDLER
// ==========================================

app.use(errorMiddleware);

module.exports = app;
