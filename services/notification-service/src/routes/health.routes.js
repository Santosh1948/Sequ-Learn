const express = require("express");

const router = express.Router();

const { sequelize } = require("../config/database");

// Liveness check.
router.get("/live", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Notification Service is running."
    });
});

// Readiness check.
router.get("/ready", async (req, res) => {
    try {
        await sequelize.authenticate();

        return res.status(200).json({
            success: true,
            message: "Notification Service is ready."
        });

    } catch (error) {
        return res.status(503).json({
            success: false,
            message: "Notification Service is not ready."
        });
    }
});

module.exports = router;