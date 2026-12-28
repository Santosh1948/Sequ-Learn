const scopeAccessService = require(
  "../services/organization-scope-access.service"
);

const requireResourceScopeAccess = (resourceType) => {
  if (!["BRANCH", "DEPARTMENT"].includes(resourceType)) {
    throw new Error(
      "Invalid resource scope configuration."
    );
  }

  return async (req, res, next) => {
    try {
      const {
        organizationId,
        branchId,
        departmentId,
      } = req.params;

      const commonOptions = {
        organizationId,
        membershipId: req.organizationMembership?.id,
        platformRoles: req.auth.platformRoles,
      };

      let resource;

      if (resourceType === "BRANCH") {
        resource = await scopeAccessService.assertBranchAccess({
          ...commonOptions,
          branchId,
        });
      } else {
        resource =
          await scopeAccessService.assertDepartmentAccess({
            ...commonOptions,
            departmentId,
          });
      }

      // The controller can use this already-authorized record
      // rather than performing the same lookup again.
      req.authorizedResource = resource;

      return next();
    } catch (error) {
      return next(error);
    }
  };
};

module.exports = requireResourceScopeAccess;