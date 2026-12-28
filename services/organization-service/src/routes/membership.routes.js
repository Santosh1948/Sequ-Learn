const express = require("express");

const membershipController = require(
  "../controllers/membership.controller"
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

const validateMembershipParams = require(
  "../middlewares/validate-membership-params.middleware"
);

const validateMembershipQuery = require(
  "../middlewares/validate-membership-query.middleware"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const router = express.Router({
  mergeParams: true,
});

// Common authorization for membership management.
const membershipManagementAccess = [
  authenticateRequest,
  validateMembershipParams,
  requireOrganizationMembership,
  requireOrganizationRole(ORGANIZATION_ROLE.ORG_ADMIN),
];

// List organization members.
router.get(
  "/",
  ...membershipManagementAccess,
  validateMembershipQuery,
  membershipController.getOrganizationMembers
);

// Get one membership.
router.get(
  "/:membershipId",
  ...membershipManagementAccess,
  membershipController.getMemberById
);

// Suspend membership.
router.patch(
  "/:membershipId/suspend",
  ...membershipManagementAccess,
  membershipController.suspendMembership
);

// Reactivate suspended membership.
router.patch(
  "/:membershipId/reactivate",
  ...membershipManagementAccess,
  membershipController.reactivateMembership
);

// Remove membership.
router.patch(
  "/:membershipId/remove",
  ...membershipManagementAccess,
  membershipController.removeMembership
);

module.exports = router;