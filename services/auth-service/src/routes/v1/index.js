const express = require('express');

const router = express.Router();

router.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Auth service v1 is healthy"
    })
});

module.exports = router;