const { Op } = require("sequelize");

const {
  MembershipRoleAssignment,
} = require("../models");

const ROLE_SCOPE = require("../constants/role-scope");
const ROLE_ASSIGNMENT_STATUS = require(
  "../constants/role-assignment-status"
);

/**
 * Find an organization-level role assigned to a membership.
 */
const findOrganizationRoleAssignment = async ({
  organizationId,
  membershipId,
  allowedRoles,
}) => {
  return MembershipRoleAssignment.findOne({
    where: {
      organizationId,
      membershipId,
      roleCode: {
        [Op.in]: allowedRoles,
      },
      scopeType: ROLE_SCOPE.ORGANIZATION,
      scopeKey: ROLE_SCOPE.ORGANIZATION,
      branchId: null,
      departmentId: null,
      status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
    },
    attributes: [
      "id",
      "organizationId",
      "membershipId",
      "roleCode",
      "scopeType",
      "scopeKey",
    ],
  });
};

module.exports = {
  findOrganizationRoleAssignment,
};