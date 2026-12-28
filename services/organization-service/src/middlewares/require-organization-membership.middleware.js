const organizationAccessService = require(
  "../services/organization-access.service"
);

const requireOrganizationMembership = async (req, res, next) => {
  try {
    const { organizationId } = req.params;
    const { userId, platformRoles = [] } = req.auth;

    // Platform SUPER_ADMIN can access organizations without membership.
    if (platformRoles.includes("SUPER_ADMIN")) {
      return next();
    }

    const { organization, membership } =
      await organizationAccessService.getActiveMembership(
        organizationId,
        userId
      );

    req.organization = organization;
    req.organizationMembership = membership;

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = requireOrganizationMembership;