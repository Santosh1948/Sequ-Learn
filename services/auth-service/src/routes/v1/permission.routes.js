const express = require("express");

const router = express.Router();

const {
    authenticate
} = require("../../middlewares/authenticate.middleware");

const {
    authorize,
    requirePlatformRole
} = require("../../middlewares/authorize.middleware");

const {
    listPermissions
} = require("../../controllers/role.controller");

router.get(
    "/",
    authenticate,
    requirePlatformRole("SUPER_ADMIN"),
    authorize("permissions.read"),
    listPermissions
);

module.exports = router;