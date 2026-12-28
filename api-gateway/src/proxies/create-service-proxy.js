const { createProxyMiddleware } = require("http-proxy-middleware");

function createServiceProxy(target) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    xfwd: true,

    timeout: 10000,
    proxyTimeout: 10000,

    on: {
      proxyReq: (proxyReq, req) => {
        const requestId =
          req.requestId ||
          req.id ||
          req.headers["x-request-id"];

        if (requestId) {
          proxyReq.setHeader("X-Request-ID", requestId);
        }
      },

      proxyRes: (proxyRes, req, res) => {
        const requestId =
          req.requestId ||
          req.id ||
          req.headers["x-request-id"];

        if (requestId) {
          res.setHeader("X-Request-ID", requestId);
        }

        // Gateway owns CORS headers.
        delete proxyRes.headers["access-control-allow-origin"];
        delete proxyRes.headers["access-control-allow-credentials"];
        delete proxyRes.headers["access-control-allow-headers"];
        delete proxyRes.headers["access-control-allow-methods"];
      },

      error: (error, req, res) => {
        // Do not expose internal upstream errors to clients.
        if (res.headersSent) {
          res.destroy(error);
          return;
        }

        const statusCode =
          error.code === "ETIMEDOUT" ? 504 : 503;

        res.status(statusCode).json({
          success: false,
          message:
            statusCode === 504
              ? "Upstream service timed out."
              : "Upstream service is temporarily unavailable.",
        });
      },
    },
  });
}

module.exports = createServiceProxy;
