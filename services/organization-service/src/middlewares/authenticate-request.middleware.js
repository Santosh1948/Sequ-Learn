const authClient = require("../services/auth-client.service");

const authenticateRequest = async (req, res, next) => {
  try {
    const authorizationHeader = req.get("authorization");

    const tokenMatch = authorizationHeader?.match(
      /^Bearer\s+(\S+)$/i
    );

    if (!tokenMatch) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const identity = await authClient.introspectAccessToken(
      tokenMatch[1]
    );

    // Trusted data returned by Auth Service.
    // Never construct this object from client-supplied headers.
    req.auth = {
      userId: identity.userId,
      email: identity.email,
      emailVerified: identity.emailVerified,
      platformRoles: identity.platformRoles,
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = authenticateRequest;