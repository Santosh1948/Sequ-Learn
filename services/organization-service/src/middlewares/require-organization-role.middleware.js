const ORGANIZATION_ROLE = require("../constants/organization-role");

const organizationRoleService = require(
  "../services/organization-role.service"
);

const validRoles = new Set(Object.values(ORGANIZATION_ROLE));

const requireOrganizationRole = (...allowedRoles) => {
  // Catch incorrect middleware configuration during application startup.
  if (
    allowedRoles.length === 0 ||
    allowedRoles.some((role) => !validRoles.has(role))
  ) {
    throw new Error(
      "Invalid organization role authorization configuration."
    );
  }

  return async (req, res, next) => {
    try {
      const membership = req.organizationMembership;
      const organization = req.organization;

      // Membership middleware must run before this middleware.
      if (!membership || !organization) {
        return res.status(403).json({
          success: false,
          message: "Active organization membership required.",
        });
      }

      const assignment =
        await organizationRoleService.findOrganizationRoleAssignment({
          organizationId: organization.id,
          membershipId: membership.id,
          allowedRoles,
        });

      if (!assignment) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to perform this action.",
        });
      }

      // Useful for controllers and audit logging.
      req.organizationRoleAssignment = assignment;

      return next();
    } catch (error) {
      return next(error);
    }
  };
};

module.exports = requireOrganizationRole;