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
    roleIdParamsSchema,
    updateRolePermissionsSchema
} = require("../../validators/role.validator");

const {
    listRoles,
    getRolePermissions,
    updateRolePermissions
} = require("../../controllers/role.controller");

// List all roles.
router.get(
    "/",
    authenticate,
    requirePlatformRole("SUPER_ADMIN"),
    authorize("roles.read"),
    listRoles
);

// View the complete permission catalogue for a role.
router.get(
    "/:roleId/permissions",
    authenticate,
    requirePlatformRole("SUPER_ADMIN"),
    authorize("roles.permissions.read"),
    validate(roleIdParamsSchema, "params"),
    getRolePermissions
);

// Replace the permission mappings for a role.
router.put(
    "/:roleId/permissions",
    authenticate,
    requirePlatformRole("SUPER_ADMIN"),
    authorize("roles.permissions.update"),
    validate(roleIdParamsSchema, "params"),
    validate(updateRolePermissionsSchema, "body"),
    updateRolePermissions
);

module.exports = router;