const requirePlatformSuperAdmin = (req, res, next) => {
  const platformRoles = req.auth?.platformRoles || [];

  if (!platformRoles.includes("SUPER_ADMIN")) {
    return res.status(403).json({
      success: false,
      message: "Platform SUPER_ADMIN permission required.",
    });
  }

  next();
};

module.exports = requirePlatformSuperAdmin;