const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        service:"performx-api-gateway",
        startus: "UP",
        timestamp: new Date().toISOString()
    })
})

module.exports = router;