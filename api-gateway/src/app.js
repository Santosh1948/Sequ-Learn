const express = require("express");
const cors = require("cors");
const helmet = require("helmet")

const routes = require("./routes");

const requestIdMiddleware =
    require("./middlewares/requst-id.middleware");

const requestLogger =
    require("./middlewares/request-logger.middleware");

const { generalApiLimiter } = require("./middlewares/rateLimiter");

const env = require("../src/config/env");

const app = express();

app.use(cors({
    origin: env.FRONTEND_URL
}));

app.use("/api",generalApiLimiter);

app.use(helmet());

app.disable("x-powered-by");

// Generate Request ID first
app.use(requestIdMiddleware);

// Log incoming requests
app.use(requestLogger);

// Register application routes
app.use(routes);

// Handle unknown endpoints
app.use((req, res) => {

    return res.status(404).json({
        success: false,
        message: "API endpoint not found",
        requestId: req.requestId
    });
});

// Global error handler
app.use((err, req, res, next) => {

    console.error({
        requestId: req.requestId,
        error: err.message
    });

    if (res.headersSent) {
        return next(err);
    }

    return res.status(500).json({
        success: false,
        message: "Internal Gateway error",
        requestId: req.requestId
    });
});

module.exports = app;