const {
  Organization,
  OrganizationMembership,
  MembershipRoleAssignment,
  Branch,
  Department,
} = require("../models");

const MEMBERSHIP_STATUS = require(
  "../constants/membership-status"
);

const ROLE_ASSIGNMENT_STATUS = require(
  "../constants/role-assignment-status"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const ROLE_SCOPE = require(
  "../constants/role-scope"
);

const RECORD_STATUS = require(
  "../constants/record-status"
);

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const findActiveAssignment = async ({
  organizationId,
  membershipId,
  roleCode,
  scopeType,
  scopeKey,
}) => {
  return MembershipRoleAssignment.findOne({
    where: {
      organizationId,
      membershipId,
      roleCode,
      scopeType,
      scopeKey,
      status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
    },
  });
};

/**
 * Checks whether a member is an organization-level ORG_ADMIN.
 */
const hasOrganizationAdminRole = async ({
  organizationId,
  membershipId,
}) => {
  const assignment = await findActiveAssignment({
    organizationId,
    membershipId,
    roleCode: ORGANIZATION_ROLE.ORG_ADMIN,
    scopeType: ROLE_SCOPE.ORGANIZATION,
    scopeKey: ROLE_SCOPE.ORGANIZATION,
  });

  return Boolean(
    assignment &&
    !assignment.branchId &&
    !assignment.departmentId
  );
};

/**
 * Checks whether a member is the BRANCH_ADMIN
 * of the requested branch.
 */
const hasBranchAdminRole = async ({
  organizationId,
  membershipId,
  branchId,
}) => {
  const assignment = await findActiveAssignment({
    organizationId,
    membershipId,
    roleCode: ORGANIZATION_ROLE.BRANCH_ADMIN,
    scopeType: ROLE_SCOPE.BRANCH,
    scopeKey: `BRANCH:${branchId}`,
  });

  return Boolean(
    assignment &&
    assignment.branchId === branchId &&
    !assignment.departmentId
  );
};

/**
 * Checks whether a member is the MANAGER
 * of the requested department.
 */
const hasDepartmentManagerRole = async ({
  organizationId,
  membershipId,
  departmentId,
}) => {
  const assignment = await findActiveAssignment({
    organizationId,
    membershipId,
    roleCode: ORGANIZATION_ROLE.MANAGER,
    scopeType: ROLE_SCOPE.DEPARTMENT,
    scopeKey: `DEPARTMENT:${departmentId}`,
  });

  return Boolean(
    assignment &&
    assignment.departmentId === departmentId &&
    !assignment.branchId
  );
};

/**
 * Checks access to a branch resource.
 */
const assertBranchAccess = async ({
  organizationId,
  branchId,
  membershipId,
  platformRoles = [],
}) => {
  const organization = await Organization.findByPk(
    organizationId,
    {
      attributes: ["id", "status"],
    }
  );

  if (!organization) {
    throw createError("Organization not found.", 404);
  }

  const isPlatformAdmin =
    platformRoles.includes("SUPER_ADMIN");

  if (
    !isPlatformAdmin &&
    (
      organization.status === "SUSPENDED" ||
      organization.status === "DEACTIVATED"
    )
  ) {
    throw createError(
      "Organization is not available.",
      403
    );
  }

  const branch = await Branch.findOne({
    where: {
      id: branchId,
      organizationId,
    },
  });

  if (!branch) {
    throw createError("Branch not found.", 404);
  }

  // Platform SUPER_ADMIN and ORG_ADMIN can inspect inactive branches.
  if (isPlatformAdmin) {
    return branch;
  }

  if (!membershipId) {
    throw createError("Active membership required.", 403);
  }

  const isOrgAdmin = await hasOrganizationAdminRole({
    organizationId,
    membershipId,
  });

  if (isOrgAdmin) {
    return branch;
  }

  if (branch.status !== RECORD_STATUS.ACTIVE) {
    throw createError("Branch not found.", 404);
  }

  const hasAccess = await hasBranchAdminRole({
    organizationId,
    membershipId,
    branchId,
  });

  if (!hasAccess) {
    throw createError(
      "You do not have access to this branch.",
      403
    );
  }

  return branch;
};

/**
 * Checks access to a department resource.
 */
const assertDepartmentAccess = async ({
  organizationId,
  departmentId,
  membershipId,
  platformRoles = [],
}) => {
  const organization = await Organization.findByPk(
    organizationId,
    {
      attributes: ["id", "status"],
    }
  );

  if (!organization) {
    throw createError("Organization not found.", 404);
  }

  const isPlatformAdmin =
    platformRoles.includes("SUPER_ADMIN");

  if (
    !isPlatformAdmin &&
    (
      organization.status === "SUSPENDED" ||
      organization.status === "DEACTIVATED"
    )
  ) {
    throw createError(
      "Organization is not available.",
      403
    );
  }

  const department = await Department.findOne({
    where: {
      id: departmentId,
      organizationId,
    },
  });

  if (!department) {
    throw createError("Department not found.", 404);
  }

  if (isPlatformAdmin) {
    return department;
  }

  if (!membershipId) {
    throw createError("Active membership required.", 403);
  }

  const isOrgAdmin = await hasOrganizationAdminRole({
    organizationId,
    membershipId,
  });

  if (isOrgAdmin) {
    return department;
  }

  // Scoped users cannot access inactive departments.
  if (department.status !== RECORD_STATUS.ACTIVE) {
    throw createError("Department not found.", 404);
  }

  // A department connected to an inactive branch is unavailable.
  if (department.branchId) {
    const branch = await Branch.findOne({
      where: {
        id: department.branchId,
        organizationId,
      },
      attributes: ["id", "status"],
    });

    if (
      !branch ||
      branch.status !== RECORD_STATUS.ACTIVE
    ) {
      throw createError("Department not found.", 404);
    }

    const hasBranchAccess = await hasBranchAdminRole({
      organizationId,
      membershipId,
      branchId: branch.id,
    });

    if (hasBranchAccess) {
      return department;
    }
  }

  const hasManagerAccess = await hasDepartmentManagerRole({
    organizationId,
    membershipId,
    departmentId,
  });

  if (hasManagerAccess) {
    return department;
  }

  throw createError(
    "You do not have access to this department.",
    403
  );
};

module.exports = {
  assertBranchAccess,
  assertDepartmentAccess,
};