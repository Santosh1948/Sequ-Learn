const { rateLimit } = require("express-rate-limit");

const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 10,                // Maximum 10 requests per IP
    standardHeaders: "draft-8",
    legacyHeaders: false,
    statusCode: 429,

    message: {
        success: false,
        message: "Too many login attempts. Please try again later.",
        code: "LOGIN_RATE_LIMIT_EXCEEDED"
    }
});

const forgotPasswordRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 5,                 // Maximum 5 requests per IP
    standardHeaders: "draft-8",
    legacyHeaders: false,
    statusCode: 429,

    message: {
        success: false,
        message: "Too many password reset requests. Please try again later.",
        code: "FORGOT_PASSWORD_RATE_LIMIT_EXCEEDED"
    }
});

module.exports = {
    loginRateLimiter,
    forgotPasswordRateLimiter
};