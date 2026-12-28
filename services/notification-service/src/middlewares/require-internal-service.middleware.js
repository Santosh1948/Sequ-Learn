const crypto = require("crypto");

const requireInternalService = (req, res, next) => {
  const serviceName = req.get("x-internal-service");

  const providedToken = req.get(
    "x-internal-service-token"
  );

  // Only explicitly registered services are allowed.
  const allowedServices = {
    "auth-service": process.env.AUTH_SERVICE_INTERNAL_TOKEN,
    "organization-service":
      process.env.ORGANIZATION_SERVICE_INTERNAL_TOKEN,
  };

  if (!serviceName || !allowedServices.hasOwnProperty(serviceName)) {
    return res.status(403).json({
      success: false,
      message: "Unauthorized internal service.",
    });
  }

  const expectedToken = allowedServices[serviceName];

  if (!expectedToken) {
    return res.status(503).json({
      success: false,
      message: "Internal service authentication is not configured.",
    });
  }

  if (!providedToken) {
    return res.status(403).json({
      success: false,
      message: "Internal service credentials required.",
    });
  }

  const expectedBuffer = Buffer.from(expectedToken);
  const providedBuffer = Buffer.from(providedToken);

  if (
    expectedBuffer.length !== providedBuffer.length ||
    !crypto.timingSafeEqual(
      expectedBuffer,
      providedBuffer
    )
  ) {
    return res.status(403).json({
      success: false,
      message: "Invalid internal service credentials.",
    });
  }

  req.internalService = serviceName;

  next();
};

module.exports = requireInternalService;