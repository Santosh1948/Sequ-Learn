const express = require("express");

const router = express.Router();

const healthRoutes = require("./health.routes");
const organizationRoutes = require("./organization.routes");
const organizationInvitationRoutes = require(
    "./organization-invitation.routes"
);
const membershipRoutes = require("./membership.routes");
const branchRoutes = require("./branch.routes");
const departmentRoutes = require("./department.routes");
const roleAssignmentRoutes = require(
  "./role-assignment.routes"
);
const invitationManagementRoutes = require(
  "./invitation-management.routes"
);
const auditLogRoutes = require("./audit-log.routes");

router.use("/health", healthRoutes);
router.use("/organizations", organizationRoutes);
router.use("/", organizationInvitationRoutes);
router.use(
  "/organizations/:organizationId/branches",
  branchRoutes
);
router.use(
  "/organizations/:organizationId/departments",
  departmentRoutes
);
router.use(
  "/organizations/:organizationId/members",
  membershipRoutes
);
router.use(
  "/organizations/:organizationId/members/:membershipId/roles",
  roleAssignmentRoutes
);
router.use(
  "/organizations/:organizationId/invitations",
  invitationManagementRoutes
);
router.use(
  "/organizations/:organizationId/audit-logs",
  auditLogRoutes
);

module.exports = router;