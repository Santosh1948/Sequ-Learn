const express = require("express");

const router = express.Router();

const internalAuth = require("../middlewares/internal-auth.middleware");

const validateNotification = require(
    "../middlewares/validate-notification.middleware"
);

const {
    createNotification
} = require("../controllers/notification.controller");

router.post(
    "/email",
    internalAuth,
    validateNotification,
    createNotification
);

module.exports = router;