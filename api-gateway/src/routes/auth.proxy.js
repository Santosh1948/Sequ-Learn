const {
    createProxyMiddleware
} = require("http-proxy-middleware");

const env = require("../config/env");

const createAuthProxy = (servicePath) => {
    return createProxyMiddleware({
        // Include the mounted path in target for HPM v3.
        target: `${env.AUTH_SERVICE_URL}${servicePath}`,

        changeOrigin: true,

        // Forward original client information.
        xfwd: true,

        // Request timeout.
        timeout: 15000,

        // Backend response timeout.
        proxyTimeout: 10000,

        on: {
            // Gateway owns CORS headers.
            proxyRes: (proxyRes) => {
                delete proxyRes.headers["access-control-allow-origin"];
                delete proxyRes.headers["access-control-allow-credentials"];
                delete proxyRes.headers["access-control-allow-headers"];
                delete proxyRes.headers["access-control-allow-methods"];
            },

            // Handle Auth Service connection failures.
            error: (error, req, res) => {
                console.error(
                    "Auth proxy error:",
                    error.code || error.message
                );

                if (res.headersSent) {
                    return;
                }

                res.statusCode = 503;
                res.setHeader(
                    "Content-Type",
                    "application/json"
                );

                res.end(JSON.stringify({
                    success: false,
                    message: "Authentication service is temporarily unavailable.",
                    code: "AUTH_SERVICE_UNAVAILABLE",
                    requestId: req.requestId || null
                }));
            }
        }
    });
};

module.exports = createAuthProxy;