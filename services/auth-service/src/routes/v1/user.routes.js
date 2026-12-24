const express = require("express");

const router = express.Router();

const {
    authenticate
} = require("../../middlewares/authenticate.middleware");

const {
    authorize,
    requirePlatformRole
} = require("../../middlewares/authorize.middleware");

const validate = require("../../middlewares/validate.middleware");

const {
    userIdParamsSchema,
    listUsersQuerySchema,
    accountActionSchema
} = require("../../validators/user-management.validator");

const {
    listUsers,
    getUser,
    suspendUser,
    reactivateUser
} = require("../../controllers/user-management.controller");

// List and search users.
router.get(
    "/",
    authenticate,
    requirePlatformRole("SUPER_ADMIN"),
    authorize("identities.read"),
    validate(listUsersQuerySchema, "query"),
    listUsers
);

// Get individual user.
router.get(
    "/:userId",
    authenticate,
    requirePlatformRole("SUPER_ADMIN"),
    authorize("identities.read"),
    validate(userIdParamsSchema, "params"),
    getUser
);

// Suspend account.
router.patch(
    "/:userId/suspend",
    authenticate,
    requirePlatformRole("SUPER_ADMIN"),
    authorize("identities.suspend"),
    validate(userIdParamsSchema, "params"),
    validate(accountActionSchema, "body"),
    suspendUser
);

// Reactivate suspended account.
router.patch(
    "/:userId/reactivate",
    authenticate,
    requirePlatformRole("SUPER_ADMIN"),
    authorize("identities.reactivate"),
    validate(userIdParamsSchema, "params"),
    validate(accountActionSchema, "body"),
    reactivateUser
);

module.exports = router;