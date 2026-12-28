const express = require("express");

const roleAssignmentController = require(
  "../controllers/role-assignment.controller"
);

const authenticateRequest = require(
  "../middlewares/authenticate-request.middleware"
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

const validateRoleAssignmentParams = require(
  "../middlewares/validate-role-assignment-params.middleware"
);

const validateRoleAssignmentQuery = require(
  "../middlewares/validate-role-assignment-query.middleware"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const {
  roleAssignmentSchema,
} = require("../validators/role-assignment.validator");

const router = express.Router({
  mergeParams: true,
});

const roleManagementAccess = [
  authenticateRequest,
  validateRoleAssignmentParams,
  requireOrganizationMembership,
  requireOrganizationRole(ORGANIZATION_ROLE.ORG_ADMIN),
];

// List active assignments; optionally include revoked history.
router.get(
  "/",
  ...roleManagementAccess,
  validateRoleAssignmentQuery,
  roleAssignmentController.getMemberRoleAssignments
);

// Assign a role.
router.post(
  "/",
  ...roleManagementAccess,
  validateRequest(roleAssignmentSchema),
  roleAssignmentController.assignRole
);

// Replace the role and scope of an existing assignment.
router.put(
  "/:assignmentId",
  ...roleManagementAccess,
  validateRequest(roleAssignmentSchema),
  roleAssignmentController.updateRoleAssignment
);

// Revoke a role without deleting its history.
router.delete(
  "/:assignmentId",
  ...roleManagementAccess,
  roleAssignmentController.revokeRoleAssignment
);

module.exports = router;