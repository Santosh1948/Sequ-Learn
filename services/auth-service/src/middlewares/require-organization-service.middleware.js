
const crypto = require("crypto");

const requireOrganizationService = (req, res, next) => {
  const expectedToken =
    process.env.ORGANIZATION_SERVICE_INTERNAL_TOKEN;

  const providedToken =
    req.get("x-internal-service-token");

  if (!expectedToken) {
    const error = new Error(
      "Organization service authentication is not configured."
    );

    error.statusCode = 500;
    return next(error);
  }

  if (!providedToken) {
    return res.status(403).json({
      success: false,
      message: "Internal service authentication required.",
    });
  }

  const expectedBuffer = Buffer.from(expectedToken);
  const providedBuffer = Buffer.from(providedToken);

  if (
    expectedBuffer.length !== providedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, providedBuffer)
  ) {
    return res.status(403).json({
      success: false,
      message: "Invalid internal service credentials.",
    });
  }

  next();
};

module.exports = requireOrganizationService;
