const express = require('express');

const router = express.Router();

router.use("/auth", require("./auth.routes"));

const roleRoutes = require("./role.routes");

const permissionRoutes = require("./permission.routes");

const userRoutes = require("./user.routes");

router.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Auth service v1 is healthy"
    })
});

if (process.env.NODE_ENV === "development") {
    router.use(
        "/cookie-debug",
        require("./cookie-debug.routes")
    );
}

router.use("/roles", roleRoutes);

router.use("/permissions", permissionRoutes);

router.use("/users", userRoutes);

module.exports = router;