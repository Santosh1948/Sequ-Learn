
const {
  Op,
} = require("sequelize");

const {
  sequelize,
  Organization,
  OrganizationMembership,
  MembershipRoleAssignment,
} = require("../models");

const MEMBERSHIP_STATUS = require(
  "../constants/membership-status"
);

const ORGANIZATION_STATUS = require(
  "../constants/organization-status"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const ROLE_SCOPE = require(
  "../constants/role-scope"
);

const auditLogService = require("./audit-log.service");

const AUDIT_ACTION = require("../constants/audit-action");

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;

  return error;
};

/**
 * Check whether the organization exists and is available.
 */
const getAvailableOrganization = async (
  organizationId,
  transaction = null
) => {
  const options = {
    attributes: ["id", "name", "status"],
  };

  if (transaction) {
    options.transaction = transaction;
    options.lock = transaction.LOCK.UPDATE;
  }

  const organization = await Organization.findByPk(
    organizationId,
    options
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
 * Return role assignments for a membership.
 */
const getMembershipRoleAssignments = () => ({
  model: MembershipRoleAssignment,
  as: "roleAssignments",
  attributes: [
    "id",
    "roleCode",
    "scopeType",
    "scopeKey",
    "branchId",
    "departmentId",
    "createdAt",
  ],
});

/**
 * Find one membership inside the specified organization.
 */
const findMembership = async (
  organizationId,
  membershipId,
  transaction
) => {
  const membership = await OrganizationMembership.findOne({
    where: {
      id: membershipId,
      organizationId,
    },
    include: [getMembershipRoleAssignments()],
    transaction,
    ...(transaction
      ? { lock: transaction.LOCK.UPDATE }
      : {}),
  });

  if (!membership) {
    throw createError(
      "Organization membership not found.",
      404
    );
  }

  return membership;
};

/**
 * Prevent organization-level ORG_ADMIN memberships
 * from being suspended or removed through these APIs.
 *
 * A dedicated administrator transfer workflow is needed
 * before allowing administrator membership changes.
 */
const ensureNotOrganizationAdmin = async (
  organizationId,
  membershipId,
  transaction
) => {
  const adminAssignment =
    await MembershipRoleAssignment.findOne({
      where: {
        organizationId,
        membershipId,
        roleCode: ORGANIZATION_ROLE.ORG_ADMIN,
        scopeType: ROLE_SCOPE.ORGANIZATION,
        scopeKey: ROLE_SCOPE.ORGANIZATION,
        branchId: null,
        departmentId: null,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

  if (adminAssignment) {
    throw createError(
      "Organization administrator membership cannot be modified through this API.",
      409
    );
  }
};

/**
 * List organization memberships.
 */
const getOrganizationMembers = async (
  organizationId,
  filters
) => {
  await getAvailableOrganization(organizationId);

  const {
    page,
    limit,
    status,
    roleCode,
  } = filters;

  const where = {
    organizationId,
  };

  if (status) {
    where.status = status;
  }

  const roleInclude = getMembershipRoleAssignments();

  // When roleCode is supplied, only memberships having
  // that role assignment will be returned.
  if (roleCode) {
    roleInclude.where = { roleCode };
    roleInclude.required = true;
  }

  const offset = (page - 1) * limit;

  const { count, rows } =
    await OrganizationMembership.findAndCountAll({
      where,
      attributes: [
        "id",
        "organizationId",
        "userId",
        "status",
        "joinedAt",
        "removedAt",
        "createdAt",
        "updatedAt",
      ],
      include: [roleInclude],
      distinct: true,
      order: [
        ["createdAt", "DESC"],
        ["id", "ASC"],
      ],
      limit,
      offset,
    });

  return {
    items: rows,
    pagination: {
      totalItems: count,
      currentPage: page,
      pageSize: limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Get one membership.
 */
const getMemberById = async (
  organizationId,
  membershipId
) => {
  await getAvailableOrganization(organizationId);

  return findMembership(
    organizationId,
    membershipId,
    null
  );
};

/**
 * Change membership status safely inside a transaction.
 */
const updateMembershipStatus = async (
  organizationId,
  membershipId,
  targetStatus,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    const membership = await findMembership(
      organizationId,
      membershipId,
      transaction
    );

    await ensureNotOrganizationAdmin(
      organizationId,
      membershipId,
      transaction
    );

    // Repeated requests are safe and idempotent.
    if (membership.status === targetStatus) {
      return membership;
    }

    // Removed memberships cannot be directly restored.
    if (
      membership.status === MEMBERSHIP_STATUS.REMOVED &&
      targetStatus !== MEMBERSHIP_STATUS.REMOVED
    ) {
      throw createError(
        "Removed membership cannot be reactivated directly. A new invitation is required.",
        409
      );
    }

    // Only active memberships can be suspended.
    if (
      targetStatus === MEMBERSHIP_STATUS.SUSPENDED &&
      membership.status !== MEMBERSHIP_STATUS.ACTIVE
    ) {
      throw createError(
        "Only active memberships can be suspended.",
        409
      );
    }

    // Only suspended memberships can be reactivated.
    if (
      targetStatus === MEMBERSHIP_STATUS.ACTIVE &&
      membership.status !== MEMBERSHIP_STATUS.SUSPENDED
    ) {
      throw createError(
        "Only suspended memberships can be reactivated.",
        409
      );
    }

    const beforeData = {
      status: membership.status,
      removedAt: membership.removedAt,
    };

    membership.status = targetStatus;

    if (targetStatus === MEMBERSHIP_STATUS.REMOVED) {
      membership.removedAt = new Date();
    }

    if (targetStatus === MEMBERSHIP_STATUS.ACTIVE) {
      membership.removedAt = null;
    }

    await membership.save({ transaction });

    const actionByStatus = {
      [MEMBERSHIP_STATUS.SUSPENDED]:
        AUDIT_ACTION.MEMBERSHIP_SUSPENDED,

      [MEMBERSHIP_STATUS.ACTIVE]:
        AUDIT_ACTION.MEMBERSHIP_REACTIVATED,

      [MEMBERSHIP_STATUS.REMOVED]:
        AUDIT_ACTION.MEMBERSHIP_REMOVED,
    };

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: actionByStatus[targetStatus],
      entityType: "MEMBERSHIP",
      entityId: membership.id,
      beforeData,
      afterData: {
        status: membership.status,
        removedAt: membership.removedAt,
      },
      transaction,
    });

    return membership;
  });
};

const suspendMembership = async (
  organizationId,
  membershipId,
  actorUserId
) => {
  return updateMembershipStatus(
    organizationId,
    membershipId,
    MEMBERSHIP_STATUS.SUSPENDED,
    actorUserId
  );
};

const reactivateMembership = async (
  organizationId,
  membershipId,
  actorUserId
) => {
  return updateMembershipStatus(
    organizationId,
    membershipId,
    MEMBERSHIP_STATUS.ACTIVE,
    actorUserId
  );
};

const removeMembership = async (
  organizationId,
  membershipId,
  actorUserId
) => {
  return updateMembershipStatus(
    organizationId,
    membershipId,
    MEMBERSHIP_STATUS.REMOVED,
    actorUserId
  );
};

module.exports = {
  getOrganizationMembers,
  getMemberById,
  suspendMembership,
  reactivateMembership,
  removeMembership,
};
