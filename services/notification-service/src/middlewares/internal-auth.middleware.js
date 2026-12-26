const crypto = require("node:crypto");

const internalAuth = (req, res, next) => {
    const expectedToken = process.env.INTERNAL_API_TOKEN;

    const authorization = req.get("authorization");

    const receivedToken = authorization?.startsWith("Bearer ")
        ? authorization.slice(7)
        : "";

    if (!expectedToken || !receivedToken) {
        return res.status(401).json({
            success: false,
            message: "Internal service authentication required."
        });
    }

    const expectedBuffer = Buffer.from(expectedToken);
    const receivedBuffer = Buffer.from(receivedToken);

    if (
        expectedBuffer.length !== receivedBuffer.length ||
        !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
        return res.status(401).json({
            success: false,
            message: "Invalid internal service credentials."
        });
    }

    return next();
};

module.exports = internalAuth;