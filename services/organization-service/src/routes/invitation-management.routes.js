const express = require("express");

const invitationManagementController = require(
  "../controllers/invitation-management.controller"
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

const validateInvitationManagementParams = require(
  "../middlewares/validate-invitation-management-params.middleware"
);

const validateInvitationQuery = require(
  "../middlewares/validate-invitation-query.middleware"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const router = express.Router({
  mergeParams: true,
});

const invitationManagementAccess = [
  authenticateRequest,
  validateInvitationManagementParams,
  requireOrganizationMembership,
  requireOrganizationRole(ORGANIZATION_ROLE.ORG_ADMIN),
];

// GET /organizations/:organizationId/invitations
router.get(
  "/",
  ...invitationManagementAccess,
  validateInvitationQuery,
  invitationManagementController.getInvitations
);

// GET /organizations/:organizationId/invitations/:invitationId
router.get(
  "/:invitationId",
  ...invitationManagementAccess,
  invitationManagementController.getInvitationById
);

// PATCH /organizations/:organizationId/invitations/:invitationId/revoke
router.patch(
  "/:invitationId/revoke",
  ...invitationManagementAccess,
  invitationManagementController.revokeInvitation
);

// PATCH /organizations/:organizationId/invitations/:invitationId/resend
router.patch(
  "/:invitationId/resend",
  ...invitationManagementAccess,
  invitationManagementController.resendInvitation
);

module.exports = router;