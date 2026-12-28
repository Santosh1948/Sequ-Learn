const verifyNotificationSource = (req, res, next) => {
  if (
    !req.internalService ||
    req.body.sourceService !== req.internalService
  ) {
    return res.status(403).json({
      success: false,
      message: "Notification source does not match authenticated service.",
    });
  }

  next();
};

module.exports = verifyNotificationSource;