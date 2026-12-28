const { Op } = require("sequelize");

const {
  sequelize,
  Organization,
  OrganizationMembership,
  MembershipRoleAssignment,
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

const ORGANIZATION_STATUS = require(
  "../constants/organization-status"
);

const auditLogService = require("./audit-log.service");

const AUDIT_ACTION = require("../constants/audit-action");

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const transferOrganizationAdmin = async ({
  organizationId,
  currentMembershipId,
  targetMembershipId,
  actorUserId,
}) => {
  if (
    !organizationId ||
    !currentMembershipId ||
    !targetMembershipId ||
    !actorUserId
  ) {
    throw createError(
      "Required organization transfer information is missing.",
      400
    );
  }

  if (currentMembershipId === targetMembershipId) {
    throw createError(
      "You are already the organization administrator.",
      400
    );
  }

  return sequelize.transaction(async (transaction) => {
    // 1. Lock the organization.
    // Organization-level role changes must use this same
    // lock order to prevent concurrent administrator transfers.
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

    if (organization.status !== ORGANIZATION_STATUS.ACTIVE) {
      throw createError(
        "Administrator transfer requires an active organization.",
        409
      );
    }

    // 2. Lock the source and target membership rows in a
    // consistent order to reduce deadlock risk.
    const membershipIds = [
      currentMembershipId,
      targetMembershipId,
    ].sort();

    const memberships = await OrganizationMembership.findAll({
      where: {
        id: {
          [Op.in]: membershipIds,
        },
        organizationId,
      },
      order: [["id", "ASC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    const membershipMap = new Map(
      memberships.map((membership) => [
        membership.id,
        membership,
      ])
    );

    const currentMembership =
      membershipMap.get(currentMembershipId);

    const targetMembership =
      membershipMap.get(targetMembershipId);

    if (
      !currentMembership ||
      currentMembership.status !== MEMBERSHIP_STATUS.ACTIVE
    ) {
      throw createError(
        "Your active organization membership was not found.",
        403
      );
    }

    if (
      !targetMembership ||
      targetMembership.status !== MEMBERSHIP_STATUS.ACTIVE
    ) {
      throw createError(
        "Target member must have an active membership in this organization.",
        404
      );
    }

    // 3. Verify the existing administrator assignment.
    const currentAssignment =
      await MembershipRoleAssignment.findOne({
        where: {
          organizationId,
          membershipId: currentMembershipId,
          roleCode: ORGANIZATION_ROLE.ORG_ADMIN,
          scopeType: ROLE_SCOPE.ORGANIZATION,
          scopeKey: ROLE_SCOPE.ORGANIZATION,
          branchId: null,
          departmentId: null,
          status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

    if (!currentAssignment) {
      throw createError(
        "Current user is not an active organization administrator.",
        403
      );
    }

    // 4. The target cannot already hold the same active role.
    const existingTargetAssignment =
      await MembershipRoleAssignment.findOne({
        where: {
          organizationId,
          membershipId: targetMembershipId,
          roleCode: ORGANIZATION_ROLE.ORG_ADMIN,
          scopeType: ROLE_SCOPE.ORGANIZATION,
          scopeKey: ROLE_SCOPE.ORGANIZATION,
          branchId: null,
          departmentId: null,
          status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

    if (existingTargetAssignment) {
      throw createError(
        "Target member is already an organization administrator.",
        409
      );
    }

    // 5. Grant the target ORG_ADMIN first.
    const newAssignment =
      await MembershipRoleAssignment.create(
        {
          organizationId,
          membershipId: targetMembershipId,
          roleCode: ORGANIZATION_ROLE.ORG_ADMIN,
          scopeType: ROLE_SCOPE.ORGANIZATION,
          scopeKey: ROLE_SCOPE.ORGANIZATION,
          branchId: null,
          departmentId: null,
          assignedByUserId: actorUserId,
          status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
          revokedAt: null,
          revokedByUserId: null,
        },
        { transaction }
      );

    // 6. Revoke the previous administrator assignment.
    currentAssignment.status =
      ROLE_ASSIGNMENT_STATUS.REVOKED;

    currentAssignment.revokedAt = new Date();
    currentAssignment.revokedByUserId = actorUserId;

    await currentAssignment.save({ transaction });

    // 7. Record the transfer.
    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.ORGANIZATION_ADMIN_TRANSFERRED,
      entityType: "ORGANIZATION",
      entityId: organizationId,
      beforeData: {
        adminMembershipId: currentMembershipId,
      },
      afterData: {
        adminMembershipId: targetMembershipId,
        previousAdminMembershipId: currentMembershipId,
        roleAssignmentId: newAssignment.id,
      },
      metadata: {
        operation: "ADMIN_TRANSFER",
      },
      transaction,
    });

    return {
      organizationId,
      previousAdminMembershipId: currentMembershipId,
      newAdminMembershipId: targetMembershipId,
      status: "TRANSFERRED",
    };
  });
};

module.exports = {
  transferOrganizationAdmin,
};
