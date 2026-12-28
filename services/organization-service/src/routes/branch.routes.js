const express = require("express");

const branchController = require(
  "../controllers/branch.controller"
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

const requireResourceScopeAccess = require(
  "../middlewares/require-resource-scope-access.middleware"
);

const validateRequest = require(
  "../middlewares/validate-request.middleware"
);

const validateBranchParams = require(
  "../middlewares/validate-branch-params.middleware"
);

const validateBranchQuery = require(
  "../middlewares/validate-branch-query.middleware"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const {
  createBranchSchema,
  updateBranchSchema,
  updateBranchStatusSchema,
} = require("../validators/branch.validator");

const router = express.Router({
  mergeParams: true,
});

// Common authorization for all branch management APIs.
const branchManagementAccess = [
  authenticateRequest,
  validateBranchParams,
  requireOrganizationMembership,
  requireOrganizationRole(ORGANIZATION_ROLE.ORG_ADMIN),
];

// Create branch.
router.post(
  "/",
  ...branchManagementAccess,
  validateRequest(createBranchSchema),
  branchController.createBranch
);

// List branches.
router.get(
  "/",
  ...branchManagementAccess,
  validateBranchQuery,
  branchController.getBranches
);

// Get one branch.
router.get(
  "/:branchId",
  authenticateRequest,
  validateBranchParams,
  requireOrganizationMembership,
  requireResourceScopeAccess("BRANCH"),
  branchController.getBranchById
);

// Update branch details.
router.patch(
  "/:branchId",
  ...branchManagementAccess,
  validateRequest(updateBranchSchema),
  branchController.updateBranch
);

// Activate or deactivate branch.
router.patch(
  "/:branchId/status",
  ...branchManagementAccess,
  validateRequest(updateBranchStatusSchema),
  branchController.updateBranchStatus
);

module.exports = router;
