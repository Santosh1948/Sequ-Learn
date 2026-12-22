const express = require("express");

const router = express.Router();

const demoCookieOptions = {
    httpOnly: true,
    secure: false, // Local HTTP development only
    sameSite: "lax",
    path: "/api/v1/cookie-debug"
};

// POST: Set cookie
router.post("/test", (req, res) => {
    res.cookie(
        "performx_cookie_demo",
        "cookie-demo-value",
        {
            ...demoCookieOptions,
            maxAge: 5 * 60 * 1000
        }
    );

    return res.status(200).json({
        success: true,
        message: "Test cookie created successfully."
    });
});

// GET: Read cookie
router.get("/test", (req, res) => {
    const cookieValue = req.cookies?.performx_cookie_demo;

    return res.status(200).json({
        success: true,
        cookieReceived: Boolean(cookieValue),
        message: cookieValue
            ? "Cookie received successfully."
            : "Cookie not found."
    });
});

// DELETE: Clear cookie
router.delete("/test", (req, res) => {
    res.clearCookie(
        "performx_cookie_demo",
        demoCookieOptions
    );

    return res.status(200).json({
        success: true,
        message: "Test cookie cleared successfully."
    });
});

module.exports = router;