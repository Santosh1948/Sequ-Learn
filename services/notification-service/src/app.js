const express = require("express");

const helmet = require("helmet");

const morgan = require("morgan");

const healthRoutes = require("./routes/health.routes");

const internalRoutes = require("./routes/internal.routes");

const app = express();

// Security headers.
app.use(helmet());

// Request body parsing.
app.use(express.json({
    limit: "100kb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "100kb"
}));

// Development request logging.
if (process.env.NODE_ENV === "development") {
    app.use(morgan("dev"));
}

// Health endpoints.
app.use("/health", healthRoutes);

app.use("/internal/v1/notifications", internalRoutes);

// Handle unknown routes.
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found."
    });
});

// Central error handler.
app.use((error, req, res, next) => {
    const statusCode = error.statusCode || 500;

    if (statusCode >= 500) {
        console.error("Notification Service error:", error.message);
    }

    return res.status(statusCode).json({
        success: false,
        message: statusCode >= 500
            ? "Internal server error."
            : error.message,
        code: error.code || "INTERNAL_SERVER_ERROR"
    });
});

module.exports = app;