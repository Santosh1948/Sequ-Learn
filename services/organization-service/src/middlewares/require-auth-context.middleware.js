const requireAuthContext = (req, res, next) => {
  // req.auth must be populated by trusted authentication middleware.
  // Never populate it directly from request headers or request body.

  if (!req.auth || !req.auth.userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  next();
};

module.exports = requireAuthContext;