const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        service: "performx-auth-service",
        status: "UP",
        timestamp: new Date().toISOString()
    })
})

module.exports = router;