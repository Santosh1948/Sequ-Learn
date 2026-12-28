const express = require("express");

const departmentController = require(
  "../controllers/department.controller"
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

const validateDepartmentParams = require(
  "../middlewares/validate-department-params.middleware"
);

const validateDepartmentQuery = require(
  "../middlewares/validate-department-query.middleware"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const {
  createDepartmentSchema,
  updateDepartmentSchema,
  updateDepartmentStatusSchema,
} = require("../validators/department.validator");

const router = express.Router({
  mergeParams: true,
});

const departmentManagementAccess = [
  authenticateRequest,
  validateDepartmentParams,
  requireOrganizationMembership,
  requireOrganizationRole(ORGANIZATION_ROLE.ORG_ADMIN),
];

router.post(
  "/",
  ...departmentManagementAccess,
  validateRequest(createDepartmentSchema),
  departmentController.createDepartment
);

router.get(
  "/",
  ...departmentManagementAccess,
  validateDepartmentQuery,
  departmentController.getDepartments
);

router.get(
  "/:departmentId",
  authenticateRequest,
  validateDepartmentParams,
  requireOrganizationMembership,
  requireResourceScopeAccess("DEPARTMENT"),
  departmentController.getDepartmentById
);

router.patch(
  "/:departmentId",
  ...departmentManagementAccess,
  validateRequest(updateDepartmentSchema),
  departmentController.updateDepartment
);

router.patch(
  "/:departmentId/status",
  ...departmentManagementAccess,
  validateRequest(updateDepartmentStatusSchema),
  departmentController.updateDepartmentStatus
);

module.exports = router;