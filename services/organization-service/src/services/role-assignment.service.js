
const { Op } = require("sequelize");

const {
  sequelize,
  Organization,
  OrganizationMembership,
  MembershipRoleAssignment,
  Branch,
  Department,
} = require("../models");

const ORGANIZATION_STATUS = require(
  "../constants/organization-status"
);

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

const auditLogService = require("./audit-log.service");
const AUDIT_ACTION = require("../constants/audit-action");

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Lock and verify the organization.
 *
 * We use a consistent lock order for role mutations:
 * Organization -> Membership -> Role Assignment.
 * This also serializes administrator changes in one organization.
 */
const getAvailableOrganization = async (
  organizationId,
  transaction
) => {
  const organization = await Organization.findByPk(
    organizationId,
    {
      transaction,
      lock: transaction.LOCK.UPDATE,
    }
  );

  if (!organization) {
    throw createError("Organization not found.", 404);
  }

  if (
    organization.status === ORGANIZATION_STATUS.SUSPENDED ||
    organization.status === ORGANIZATION_STATUS.DEACTIVATED
  ) {
    throw createError(
      "Organization is not available.",
      403
    );
  }

  return organization;
};

/**
 * Lock and verify an active membership.
 */
const getActiveMembership = async (
  organizationId,
  membershipId,
  transaction
) => {
  const membership = await OrganizationMembership.findOne({
    where: {
      id: membershipId,
      organizationId,
      status: MEMBERSHIP_STATUS.ACTIVE,
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!membership) {
    throw createError(
      "Active organization membership not found.",
      404
    );
  }

  return membership;
};

/**
 * Resolve and validate the role's scope.
 */
const resolveRoleScope = async (
  organizationId,
  data,
  transaction
) => {
  const { roleCode } = data;

  const branchId = data.branchId || null;
  const departmentId = data.departmentId || null;

  switch (roleCode) {
    case ORGANIZATION_ROLE.ORG_ADMIN:
    case ORGANIZATION_ROLE.HR:
    case ORGANIZATION_ROLE.EMPLOYEE: {
      if (branchId || departmentId) {
        throw createError(
          "This role must have organization-wide scope.",
          400
        );
      }

      return {
        scopeType: ROLE_SCOPE.ORGANIZATION,
        scopeKey: ROLE_SCOPE.ORGANIZATION,
        branchId: null,
        departmentId: null,
      };
    }

    case ORGANIZATION_ROLE.BRANCH_ADMIN: {
      if (!branchId || departmentId) {
        throw createError(
          "BRANCH_ADMIN requires a branch and cannot have a department scope.",
          400
        );
      }

      const branch = await Branch.findOne({
        where: {
          id: branchId,
          organizationId,
          status: RECORD_STATUS.ACTIVE,
        },
        transaction,
      });

      if (!branch) {
        throw createError(
          "Active branch not found in this organization.",
          404
        );
      }

      return {
        scopeType: ROLE_SCOPE.BRANCH,
        scopeKey: `BRANCH:${branchId}`,
        branchId,
        departmentId: null,
      };
    }

    case ORGANIZATION_ROLE.MANAGER: {
      if (!departmentId || branchId) {
        throw createError(
          "MANAGER requires a department and cannot have a separate branch scope.",
          400
        );
      }

      const department = await Department.findOne({
        where: {
          id: departmentId,
          organizationId,
          status: RECORD_STATUS.ACTIVE,
        },
        transaction,
      });

      if (!department) {
        throw createError(
          "Active department not found in this organization.",
          404
        );
      }

      // A department can belong to a branch.
      // Do not assign a manager to it if that branch is inactive.
      if (department.branchId) {
        const branch = await Branch.findOne({
          where: {
            id: department.branchId,
            organizationId,
            status: RECORD_STATUS.ACTIVE,
          },
          transaction,
        });

        if (!branch) {
          throw createError(
            "The department's branch is not active.",
            409
          );
        }
      }

      return {
        scopeType: ROLE_SCOPE.DEPARTMENT,
        scopeKey: `DEPARTMENT:${departmentId}`,
        branchId: null,
        departmentId,
      };
    }

    default:
      throw createError("Unsupported organization role.", 400);
  }
};

/**
 * Check for an existing active assignment with the same scope.
 */
const ensureAssignmentDoesNotExist = async ({
  membershipId,
  roleCode,
  scopeKey,
  excludeAssignmentId,
  transaction,
}) => {
  const where = {
    membershipId,
    roleCode,
    scopeKey,
    status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
  };

  if (excludeAssignmentId) {
    where.id = {
      [Op.ne]: excludeAssignmentId,
    };
  }

  const existingAssignment =
    await MembershipRoleAssignment.findOne({
      where,
      transaction,
    });

  if (existingAssignment) {
    throw createError(
      "This role is already assigned to the member for this scope.",
      409
    );
  }
};

/**
 * Check whether an assignment represents an
 * organization-level ORG_ADMIN role.
 */
const isOrganizationAdminAssignment = (assignment) => {
  return (
    assignment.roleCode === ORGANIZATION_ROLE.ORG_ADMIN &&
    assignment.scopeType === ROLE_SCOPE.ORGANIZATION &&
    assignment.scopeKey === ROLE_SCOPE.ORGANIZATION &&
    !assignment.branchId &&
    !assignment.departmentId &&
    assignment.status === ROLE_ASSIGNMENT_STATUS.ACTIVE
  );
};

/**
 * Ensure at least one other active organization-level ORG_ADMIN exists.
 *
 * We check membership status as well as assignment status.
 * A suspended member must not count as an active administrator.
 */
const ensureAnotherActiveOrganizationAdmin = async (
  organizationId,
  assignmentId,
  transaction
) => {
  const anotherAdmin = await MembershipRoleAssignment.findOne({
    where: {
      id: {
        [Op.ne]: assignmentId,
      },
      organizationId,
      roleCode: ORGANIZATION_ROLE.ORG_ADMIN,
      scopeType: ROLE_SCOPE.ORGANIZATION,
      scopeKey: ROLE_SCOPE.ORGANIZATION,
      branchId: null,
      departmentId: null,
      status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
    },
    include: [
      {
        model: OrganizationMembership,
        as: "membership",
        attributes: [],
        required: true,
        where: {
          organizationId,
          status: MEMBERSHIP_STATUS.ACTIVE,
        },
      },
    ],
    transaction,
  });

  if (!anotherAdmin) {
    throw createError(
      "The organization must have at least one active ORG_ADMIN.",
      409
    );
  }
};

/**
 * Find an assignment belonging to the requested organization
 * and membership. The row is locked for mutation.
 */
const getAssignmentForUpdate = async (
  organizationId,
  membershipId,
  assignmentId,
  transaction
) => {
  const assignment = await MembershipRoleAssignment.findOne({
    where: {
      id: assignmentId,
      organizationId,
      membershipId,
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!assignment) {
    throw createError("Role assignment not found.", 404);
  }

  if (assignment.status === ROLE_ASSIGNMENT_STATUS.REVOKED) {
    throw createError(
      "This role assignment has already been revoked.",
      409
    );
  }

  return assignment;
};

/**
 * List role assignments for a membership.
 *
 * By default, only active assignments are returned.
 * Organization admins can request revoked history.
 */
const getMemberRoleAssignments = async (
  organizationId,
  membershipId,
  includeRevoked = false
) => {
  const organization = await Organization.findByPk(
    organizationId,
    {
      attributes: ["id", "status"],
    }
  );

  if (!organization) {
    throw createError("Organization not found.", 404);
  }

  const membership = await OrganizationMembership.findOne({
    where: {
      id: membershipId,
      organizationId,
    },
    attributes: ["id"],
  });

  if (!membership) {
    throw createError(
      "Organization membership not found.",
      404
    );
  }

  const where = {
    organizationId,
    membershipId,
  };

  if (!includeRevoked) {
    where.status = ROLE_ASSIGNMENT_STATUS.ACTIVE;
  }

  return MembershipRoleAssignment.findAll({
    where,
    attributes: [
      "id",
      "organizationId",
      "membershipId",
      "roleCode",
      "scopeType",
      "scopeKey",
      "branchId",
      "departmentId",
      "assignedByUserId",
      "status",
      "revokedAt",
      "revokedByUserId",
      "createdAt",
      "updatedAt",
    ],
    order: [["createdAt", "DESC"]],
  });
};

/**
 * Assign a role to an active membership.
 */
const assignRole = async (
  organizationId,
  membershipId,
  data,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    await getActiveMembership(
      organizationId,
      membershipId,
      transaction
    );

    const roleScope = await resolveRoleScope(
      organizationId,
      data,
      transaction
    );

    await ensureAssignmentDoesNotExist({
      membershipId,
      roleCode: data.roleCode,
      scopeKey: roleScope.scopeKey,
      transaction,
    });

    const assignment = await MembershipRoleAssignment.create(
      {
        organizationId,
        membershipId,
        roleCode: data.roleCode,
        scopeType: roleScope.scopeType,
        scopeKey: roleScope.scopeKey,
        branchId: roleScope.branchId,
        departmentId: roleScope.departmentId,
        assignedByUserId: actorUserId,
        status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
        revokedAt: null,
        revokedByUserId: null,
      },
      { transaction }
    );

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.ROLE_ASSIGNED,
      entityType: "ROLE_ASSIGNMENT",
      entityId: assignment.id,
      afterData: {
        roleCode: assignment.roleCode,
        scopeType: assignment.scopeType,
        scopeKey: assignment.scopeKey,
      },
      transaction,
    });

    return assignment;
  });
};

/**
 * Replace an existing role assignment with a new role/scope.
 */
const updateRoleAssignment = async (
  organizationId,
  membershipId,
  assignmentId,
  data,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    await getActiveMembership(
      organizationId,
      membershipId,
      transaction
    );

    const assignment = await getAssignmentForUpdate(
      organizationId,
      membershipId,
      assignmentId,
      transaction
    );

    const roleScope = await resolveRoleScope(
      organizationId,
      data,
      transaction
    );

    const remainsOrganizationAdmin =
      data.roleCode === ORGANIZATION_ROLE.ORG_ADMIN &&
      roleScope.scopeType === ROLE_SCOPE.ORGANIZATION;

    if (
      isOrganizationAdminAssignment(assignment) &&
      !remainsOrganizationAdmin
    ) {
      await ensureAnotherActiveOrganizationAdmin(
        organizationId,
        assignment.id,
        transaction
      );
    }

    await ensureAssignmentDoesNotExist({
      membershipId,
      roleCode: data.roleCode,
      scopeKey: roleScope.scopeKey,
      excludeAssignmentId: assignment.id,
      transaction,
    });

    const beforeData = {
      roleCode: assignment.roleCode,
      scopeType: assignment.scopeType,
      scopeKey: assignment.scopeKey,
      branchId: assignment.branchId,
      departmentId: assignment.departmentId,
    };

    assignment.roleCode = data.roleCode;
    assignment.scopeType = roleScope.scopeType;
    assignment.scopeKey = roleScope.scopeKey;
    assignment.branchId = roleScope.branchId;
    assignment.departmentId = roleScope.departmentId;

    await assignment.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.ROLE_UPDATED,
      entityType: "ROLE_ASSIGNMENT",
      entityId: assignment.id,
      beforeData,
      afterData: {
        roleCode: assignment.roleCode,
        scopeType: assignment.scopeType,
        scopeKey: assignment.scopeKey,
        branchId: assignment.branchId,
        departmentId: assignment.departmentId,
      },
      transaction,
    });

    return assignment;
  });
};

/**
 * Revoke an active role assignment without deleting its history.
 */
const revokeRoleAssignment = async (
  organizationId,
  membershipId,
  assignmentId,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    await getActiveMembership(
      organizationId,
      membershipId,
      transaction
    );

    const assignment = await getAssignmentForUpdate(
      organizationId,
      membershipId,
      assignmentId,
      transaction
    );

    if (isOrganizationAdminAssignment(assignment)) {
      await ensureAnotherActiveOrganizationAdmin(
        organizationId,
        assignment.id,
        transaction
      );
    }

    const beforeData = {
      roleCode: assignment.roleCode,
      scopeType: assignment.scopeType,
      scopeKey: assignment.scopeKey,
      status: assignment.status,
    };

    assignment.status = ROLE_ASSIGNMENT_STATUS.REVOKED;
    assignment.revokedAt = new Date();
    assignment.revokedByUserId = actorUserId;

    await assignment.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.ROLE_REVOKED,
      entityType: "ROLE_ASSIGNMENT",
      entityId: assignment.id,
      beforeData,
      afterData: {
        roleCode: assignment.roleCode,
        scopeType: assignment.scopeType,
        scopeKey: assignment.scopeKey,
        status: assignment.status,
        revokedAt: assignment.revokedAt,
      },
      transaction,
    });

    return assignment;
  });
};

module.exports = {
  getMemberRoleAssignments,
  assignRole,
  updateRoleAssignment,
  revokeRoleAssignment,
};
