const express = require("express");

const router = express.Router();

const sequelize = require("../config/database");

router.get("/live", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Organization Service is running."
    });
});

router.get("/ready", async (req, res) => {
    try {
        await sequelize.authenticate();

        return res.status(200).json({
            success: true,
            message: "Organization Service is ready."
        });

    } catch (error) {
        return res.status(503).json({
            success: false,
            message: "Organization Service is not ready."
        });
    }
});

module.exports = router;