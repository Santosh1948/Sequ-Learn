const express = require("express");

const router = express.Router();

const requireInternalService = require(
  "../middlewares/require-internal-service.middleware"
);

const verifyNotificationSource = require(
  "../middlewares/verify-notification-source.middleware"
);

const validateNotification = require(
  "../middlewares/validate-notification.middleware"
);

const {
  createNotification
} = require("../controllers/notification.controller");

router.post(
  "/email",
  requireInternalService,
  verifyNotificationSource,
  validateNotification,
  createNotification
);

module.exports = router;
