const express = require("express");

const organizationController = require(
  "../controllers/organization.controller"
);

const organizationAdminController = require(
  "../controllers/organization-admin.controller"
);

const authenticateRequest = require(
  "../middlewares/authenticate-request.middleware"
);

const requirePlatformSuperAdmin = require(
  "../middlewares/require-platform-super-admin.middleware"
);

const requireOrganizationMembership = require(
  "../middlewares/require-organization-membership.middleware"
);

const requireOrganizationRole = require(
  "../middlewares/require-organization-role.middleware"
);

const validateRequest = require(
  "../middlewares/validate-request.middleware"
);

const validateOrganizationId = require(
  "../middlewares/validate-organization-id.middleware"
);

const validateOrganizationQuery = require(
  "../middlewares/validate-organization-query.middleware"
);

const {
  createOrganizationSchema,
} = require("../validators/organization.validator");

const {
  updateOrganizationSchema,
  updateOrganizationStatusSchema,
} = require("../validators/organization-management.validator");

const {
  transferOrganizationAdminSchema,
} = require("../validators/organization-admin.validator");

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const router = express.Router();

// Platform SUPER_ADMIN: list all organizations.
router.get(
  "/",
  authenticateRequest,
  requirePlatformSuperAdmin,
  validateOrganizationQuery,
  organizationController.getOrganizations
);

// Platform SUPER_ADMIN: create organization.
router.post(
  "/",
  authenticateRequest,
  requirePlatformSuperAdmin,
  validateRequest(createOrganizationSchema),
  organizationController.createOrganization
);

// Existing organization retrieval.
// Active member or Platform SUPER_ADMIN through the
// existing membership middleware's platform bypass.
router.get(
  "/:organizationId",
  authenticateRequest,
  validateOrganizationId,
  requireOrganizationMembership,
  organizationController.getOrganizationById
);

// Platform SUPER_ADMIN: update organization details.
router.patch(
  "/:organizationId",
  authenticateRequest,
  requirePlatformSuperAdmin,
  validateOrganizationId,
  validateRequest(updateOrganizationSchema),
  organizationController.updateOrganization
);

// Platform SUPER_ADMIN: change organization lifecycle status.
router.patch(
  "/:organizationId/status",
  authenticateRequest,
  requirePlatformSuperAdmin,
  validateOrganizationId,
  validateRequest(updateOrganizationStatusSchema),
  organizationController.updateOrganizationStatus
);

// ORG_ADMIN: transfer organization administrator role.
router.post(
  "/:organizationId/admin-transfer",
  authenticateRequest,
  validateOrganizationId,
  requireOrganizationMembership,
  requireOrganizationRole(ORGANIZATION_ROLE.ORG_ADMIN),
  validateRequest(transferOrganizationAdminSchema),
  organizationAdminController.transferOrganizationAdmin
);

module.exports = router;
