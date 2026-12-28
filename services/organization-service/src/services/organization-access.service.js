const {
  Organization,
  OrganizationMembership,
} = require("../models");

const MEMBERSHIP_STATUS = require("../constants/membership-status");

const ORGANIZATION_STATUS = require("../constants/organization-status");

const getActiveMembership = async (organizationId, userId) => {
  const organization = await Organization.findByPk(organizationId, {
    attributes: ["id", "name", "slug", "status"],
  });

  if (!organization) {
    const error = new Error("Organization not found.");
    error.statusCode = 404;
    throw error;
  }

  if (
    organization.status === ORGANIZATION_STATUS.SUSPENDED ||
    organization.status === ORGANIZATION_STATUS.DEACTIVATED
  ) {
    const error = new Error("Organization is not available.");
    error.statusCode = 403;
    throw error;
  }

  const membership = await OrganizationMembership.findOne({
    where: {
      organizationId,
      userId,
      status: MEMBERSHIP_STATUS.ACTIVE,
    },
  });

  if (!membership) {
    const error = new Error(
      "You do not have access to this organization."
    );

    error.statusCode = 403;
    throw error;
  }

  return {
    organization,
    membership,
  };
};

module.exports = {
  getActiveMembership,
};