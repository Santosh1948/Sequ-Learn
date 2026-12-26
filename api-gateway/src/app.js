const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const routes = require("./routes");
const createAuthProxy = require("./routes/auth.proxy");

const requestIdMiddleware =
    require("./middlewares/requst-id.middleware");

const requestLogger =
    require("./middlewares/request-logger.middleware");

const { generalApiLimiter } = require("./middlewares/rateLimiter");

const env = require("../src/config/env");

const app = express();

app.disable("x-powered-by");

// 1. Security headers.
app.use(helmet());

// 2. CORS configuration.
app.use(cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-CSRF-Token",
        "X-Request-ID"
    ],
    exposedHeaders: [
        "X-Request-ID"
    ]
}));

// 3. Request ID first.
app.use(requestIdMiddleware);

// 4. Request logging.
app.use(requestLogger);

// 5. General API rate limiter.
app.use("/api", generalApiLimiter);

// 6. Auth Service proxy routes.
app.use(
    "/api/v1/auth",
    createAuthProxy("/api/v1/auth")
);

// User management APIs.
app.use(
    "/api/v1/users",
    createAuthProxy("/api/v1/users")
);

// Role management APIs.
app.use(
    "/api/v1/roles",
    createAuthProxy("/api/v1/roles")
);

// Permission management APIs.
app.use(
    "/api/v1/permissions",
    createAuthProxy("/api/v1/permissions")
);

// 7. Existing routes.
app.use("/", routes);

// 8. Handle unknown endpoints.
app.use((req, res) => {

    return res.status(404).json({
        success: false,
        message: "API endpoint not found",
        requestId: req.requestId
    });
});

// Global error handler.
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
