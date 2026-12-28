const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const routes = require("./routes");
const registerServiceProxies = require("./proxies/register-service-proxies");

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

// 2. Request ID first.
app.use(requestIdMiddleware);

// 3. Rate limiting.
app.use("/api", generalApiLimiter);

// 4. Request logging.
app.use(requestLogger);

// 5. CORS configuration.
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

// 6. Service proxies (before body parsers so bodies stream unmodified).
registerServiceProxies(app);

// 7. Body parsers for Gateway-owned routes.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 8. Gateway-owned routes.
app.use("/", routes);

// 9. Handle unknown endpoints.
app.use((req, res) => {

    return res.status(404).json({
        success: false,
        message: "API endpoint not found",
        requestId: req.requestId
    });
});

// 10. Global error handler.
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
