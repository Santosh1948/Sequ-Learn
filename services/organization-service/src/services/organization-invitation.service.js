
const { Op } = require("sequelize");

const {
  sequelize,
  Organization,
  Branch,
  Department,
  OrganizationMembership,
  OrganizationInvitation,
  MembershipRoleAssignment,
  OrganizationNotificationOutbox,
} = require("../models");

const MEMBERSHIP_STATUS = require(
  "../constants/membership-status"
);

const INVITATION_STATUS = require(
  "../constants/invitation-status"
);

const NOTIFICATION_OUTBOX_STATUS = require(
  "../constants/notification-outbox-status"
);

const ORGANIZATION_STATUS = require(
  "../constants/organization-status"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const ROLE_SCOPE = require("../constants/role-scope");
const ROLE_ASSIGNMENT_STATUS = require(
  "../constants/role-assignment-status"
);

const {
  generateInvitationToken,
  hashInvitationToken,
} = require("../utils/invitation-token.util");

const notificationOutboxService = require(
  "./notification-outbox.service"
);

const auditLogService = require("./audit-log.service");

const AUDIT_ACTION = require("../constants/audit-action");

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const INVITATION_RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_INVITATION_RESENDS = 5;

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const ensureOrganizationAvailable = (organization) => {
  if (
    organization.status === ORGANIZATION_STATUS.SUSPENDED ||
    organization.status === ORGANIZATION_STATUS.DEACTIVATED
  ) {
    throw createError(
      "Organization is not available.",
      403
    );
  }
};

/**
 * Determines the role scope and validates required scope IDs.
 */
const resolveRoleScope = (roleCode, branchId, departmentId) => {
  switch (roleCode) {
    case ORGANIZATION_ROLE.ORG_ADMIN:
    case ORGANIZATION_ROLE.HR:
    case ORGANIZATION_ROLE.EMPLOYEE:
      if (branchId || departmentId) {
        throw createError(
          "This role must be assigned at organization scope.",
          400
        );
      }

      return {
        scopeType: ROLE_SCOPE.ORGANIZATION,
        scopeKey: ROLE_SCOPE.ORGANIZATION,
        branchId: null,
        departmentId: null,
      };

    case ORGANIZATION_ROLE.BRANCH_ADMIN:
      if (!branchId || departmentId) {
        throw createError(
          "BRANCH_ADMIN requires a branch and cannot have a department scope.",
          400
        );
      }

      return {
        scopeType: ROLE_SCOPE.BRANCH,
        scopeKey: `BRANCH:${branchId}`,
        branchId,
        departmentId: null,
      };

    case ORGANIZATION_ROLE.MANAGER:
      if (!departmentId || branchId) {
        throw createError(
          "MANAGER requires a department and cannot have a separate branch scope.",
          400
        );
      }

      return {
        scopeType: ROLE_SCOPE.DEPARTMENT,
        scopeKey: `DEPARTMENT:${departmentId}`,
        branchId: null,
        departmentId,
      };

    default:
      throw createError("Unsupported organization role.", 400);
  }
};

/**
 * Checks whether the authenticated user can invite the requested role.
 *
 * Platform SUPER_ADMIN:
 *   Can invite the initial ORG_ADMIN.
 *
 * Organization ORG_ADMIN:
 *   Can invite HR, BRANCH_ADMIN, MANAGER and EMPLOYEE.
 *
 * Organization HR:
 *   Can invite EMPLOYEE only.
 */
const authorizeInvitationCreation = async ({
  organization,
  actor,
  roleCode,
  transaction,
}) => {
  const isPlatformSuperAdmin =
    actor.platformRoles.includes("SUPER_ADMIN");

  if (isPlatformSuperAdmin) {
    if (roleCode !== ORGANIZATION_ROLE.ORG_ADMIN) {
      throw createError(
        "Platform SUPER_ADMIN can create the initial ORG_ADMIN invitation only.",
        403
      );
    }

    return;
  }

  const membership = await OrganizationMembership.findOne({
    where: {
      organizationId: organization.id,
      userId: actor.userId,
      status: MEMBERSHIP_STATUS.ACTIVE,
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!membership) {
    throw createError(
      "Active organization membership required.",
      403
    );
  }

  const assignments = await MembershipRoleAssignment.findAll({
    where: {
      organizationId: organization.id,
      membershipId: membership.id,
      roleCode: [
        ORGANIZATION_ROLE.ORG_ADMIN,
        ORGANIZATION_ROLE.HR,
      ],
      scopeType: ROLE_SCOPE.ORGANIZATION,
      scopeKey: ROLE_SCOPE.ORGANIZATION,
      branchId: null,
      departmentId: null,
    },
    attributes: ["roleCode"],
    transaction,
  });

  const assignedRoles = assignments.map(
    (assignment) => assignment.roleCode
  );

  if (
    assignedRoles.includes(ORGANIZATION_ROLE.ORG_ADMIN)
  ) {
    if (roleCode === ORGANIZATION_ROLE.ORG_ADMIN) {
      throw createError(
        "Only Platform SUPER_ADMIN can invite another ORG_ADMIN.",
        403
      );
    }

    return;
  }

  if (
    assignedRoles.includes(ORGANIZATION_ROLE.HR) &&
    roleCode === ORGANIZATION_ROLE.EMPLOYEE
  ) {
    return;
  }

  throw createError(
    "You are not authorized to invite this organization role.",
    403
  );
};

/**
 * Validates that the requested branch or department belongs
 * to the organization and is active.
 */
const validateInvitationScope = async ({
  organizationId,
  roleCode,
  branchId,
  departmentId,
  transaction,
}) => {
  if (roleCode === ORGANIZATION_ROLE.BRANCH_ADMIN) {
    const branch = await Branch.findOne({
      where: {
        id: branchId,
        organizationId,
        status: "ACTIVE",
      },
      transaction,
    });

    if (!branch) {
      throw createError(
        "Active branch not found in this organization.",
        404
      );
    }
  }

  if (roleCode === ORGANIZATION_ROLE.MANAGER) {
    const department = await Department.findOne({
      where: {
        id: departmentId,
        organizationId,
        status: "ACTIVE",
      },
      transaction,
    });

    if (!department) {
      throw createError(
        "Active department not found in this organization.",
        404
      );
    }
  }
};

/**
 * Verify that the organization exists and is available.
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
    organization.status === "SUSPENDED" ||
    organization.status === "DEACTIVATED"
  ) {
    throw createError(
      "Organization is not available.",
      403
    );
  }

  return organization;
};

/**
 * Mark expired pending invitations as EXPIRED.
 *
 * The organization row is locked first by the caller.
 * This follows the same lock order used by invitation creation
 * and acceptance.
 */
const expirePendingInvitations = async (
  organizationId,
  transaction
) => {
  const expiredInvitations = await OrganizationInvitation.findAll({
    where: {
      organizationId,
      status: INVITATION_STATUS.PENDING,
      expiresAt: {
        [Op.lte]: new Date(),
      },
    },
    attributes: ["id", "status"],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  for (const invitation of expiredInvitations) {
    invitation.status = INVITATION_STATUS.EXPIRED;

    await invitation.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorType: "SYSTEM",
      action: AUDIT_ACTION.INVITATION_EXPIRED,
      entityType: "INVITATION",
      entityId: invitation.id,
      beforeData: {
        status: INVITATION_STATUS.PENDING,
      },
      afterData: {
        status: INVITATION_STATUS.EXPIRED,
      },
      transaction,
    });
  }
};

/**
 * Returns safe invitation fields.
 * Never expose the token hash.
 */
const toPublicInvitation = (invitation) => ({
  id: invitation.id,
  organizationId: invitation.organizationId,
  email: invitation.email,
  invitedUserId: invitation.invitedUserId,
  roleCode: invitation.roleCode,
  branchId: invitation.branchId,
  departmentId: invitation.departmentId,
  invitedByUserId: invitation.invitedByUserId,
  status: invitation.status,
  expiresAt: invitation.expiresAt,
  acceptedAt: invitation.acceptedAt,
  acceptedByUserId: invitation.acceptedByUserId,
  revokedAt: invitation.revokedAt,
  revokedByUserId: invitation.revokedByUserId,
  resendCount: invitation.resendCount,
  lastResentAt: invitation.lastResentAt,
  createdAt: invitation.createdAt,
  updatedAt: invitation.updatedAt,
});

/**
 * Creates an organization invitation.
 */
const createOrganizationInvitation = async (
  organizationId,
  input,
  actor
) => {
  if (!actor || !actor.userId) {
    throw createError("Authentication required.", 401);
  }

  if (
    !Array.isArray(actor.platformRoles) ||
    typeof actor.emailVerified !== "boolean" ||
    !actor.emailVerified
  ) {
    throw createError(
      "A verified email address is required.",
      403
    );
  }

  const roleScope = resolveRoleScope(
    input.roleCode,
    input.branchId,
    input.departmentId
  );

  const rawToken = generateInvitationToken();
  const tokenHash = hashInvitationToken(rawToken);

  const expiresAt = new Date(
    Date.now() + INVITATION_TTL_MS
  );

  const result = await sequelize.transaction(
    async (transaction) => {
      // Lock the organization row to serialize invitation creation
      // for this organization.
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

      ensureOrganizationAvailable(organization);

      await authorizeInvitationCreation({
        organization,
        actor,
        roleCode: input.roleCode,
        transaction,
      });

      await validateInvitationScope({
        organizationId,
        roleCode: input.roleCode,
        branchId: input.branchId,
        departmentId: input.departmentId,
        transaction,
      });

      const normalizedEmail = input.email.trim().toLowerCase();

      const existingInvitation =
        await OrganizationInvitation.findOne({
          where: {
            organizationId,
            email: normalizedEmail,
            status: INVITATION_STATUS.PENDING,
          },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

      if (existingInvitation) {
        if (existingInvitation.expiresAt > new Date()) {
          throw createError(
            "A pending invitation already exists for this email.",
            409
          );
        }

        existingInvitation.status = INVITATION_STATUS.EXPIRED;
        await existingInvitation.save({ transaction });

        await auditLogService.writeAuditLog({
          organizationId,
          actorType: "SYSTEM",
          action: AUDIT_ACTION.INVITATION_EXPIRED,
          entityType: "INVITATION",
          entityId: existingInvitation.id,
          beforeData: {
            status: INVITATION_STATUS.PENDING,
          },
          afterData: {
            status: INVITATION_STATUS.EXPIRED,
          },
          transaction,
        });
      }

      const invitation = await OrganizationInvitation.create(
        {
          organizationId,
          email: normalizedEmail,
          invitedUserId: null,
          roleCode: input.roleCode,
          branchId: input.branchId || null,
          departmentId: input.departmentId || null,
          invitedByUserId: actor.userId,
          tokenHash,
          status: INVITATION_STATUS.PENDING,
          expiresAt,
        },
        { transaction }
      );

      await notificationOutboxService.createInvitationEmailOutbox({
        organizationId,
        invitationId: invitation.id,
        recipientEmail: invitation.email,
        organizationName: organization.name,
        roleCode: invitation.roleCode,
        rawToken,
        expiresAt: invitation.expiresAt,
        transaction,
      });

      await auditLogService.writeAuditLog({
        organizationId,
        actorUserId: actor.userId,
        action: AUDIT_ACTION.INVITATION_CREATED,
        entityType: "INVITATION",
        entityId: invitation.id,
        afterData: {
          email: invitation.email,
          roleCode: invitation.roleCode,
          branchId: invitation.branchId,
          departmentId: invitation.departmentId,
          status: invitation.status,
          expiresAt: invitation.expiresAt,
        },
        transaction,
      });

      return invitation;
    }
  );

  return {
    invitation: toPublicInvitation(result),
    notificationStatus: "PENDING",
  };
};

/**
 * Accepts an organization invitation.
 *
 * Membership + role assignment + invitation status update
 * happen in one database transaction.
 */
const acceptOrganizationInvitation = async (token, actor) => {
  if (!actor || !actor.userId) {
    throw createError("Authentication required.", 401);
  }

  if (!actor.emailVerified || !actor.email) {
    throw createError(
      "A verified email address is required to accept an invitation.",
      403
    );
  }

  const normalizedEmail = actor.email.trim().toLowerCase();
  const tokenHash = hashInvitationToken(token);

  // Read the organization ID first so that all transactions
  // lock rows in the same order: Organization -> Invitation.
  const invitationReference =
    await OrganizationInvitation.findOne({
      where: { tokenHash },
      attributes: ["id", "organizationId"],
    });

  if (!invitationReference) {
    throw createError("Invalid invitation.", 404);
  }

  const outcome = await sequelize.transaction(
    async (transaction) => {
      const organization = await Organization.findByPk(
        invitationReference.organizationId,
        {
          transaction,
          lock: transaction.LOCK.UPDATE,
        }
      );

      if (!organization) {
        throw createError("Organization not found.", 404);
      }

      const invitation = await OrganizationInvitation.findOne({
        where: {
          id: invitationReference.id,
          tokenHash,
          organizationId: organization.id,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!invitation) {
        throw createError("Invalid invitation.", 404);
      }

      // Make a repeated acceptance request safe for the same user.
      if (
        invitation.status === INVITATION_STATUS.ACCEPTED &&
        invitation.acceptedByUserId === actor.userId
      ) {
        return {
          alreadyAccepted: true,
          organizationId: organization.id,
        };
      }

      if (invitation.status !== INVITATION_STATUS.PENDING) {
        throw createError(
          "This invitation is no longer available.",
          409
        );
      }

      if (invitation.expiresAt <= new Date()) {
        invitation.status = INVITATION_STATUS.EXPIRED;
        await invitation.save({ transaction });

        await auditLogService.writeAuditLog({
          organizationId: organization.id,
          actorType: "SYSTEM",
          action: AUDIT_ACTION.INVITATION_EXPIRED,
          entityType: "INVITATION",
          entityId: invitation.id,
          beforeData: {
            status: INVITATION_STATUS.PENDING,
          },
          afterData: {
            status: INVITATION_STATUS.EXPIRED,
          },
          transaction,
        });

        return { expired: true };
      }

      if (invitation.email !== normalizedEmail) {
        throw createError(
          "This invitation belongs to a different email address.",
          403
        );
      }

      if (
        invitation.invitedUserId &&
        invitation.invitedUserId !== actor.userId
      ) {
        throw createError(
          "This invitation belongs to another user.",
          403
        );
      }

      ensureOrganizationAvailable(organization);

      const roleScope = resolveRoleScope(
        invitation.roleCode,
        invitation.branchId,
        invitation.departmentId
      );

      const existingMembership =
        await OrganizationMembership.findOne({
          where: {
            organizationId: organization.id,
            userId: actor.userId,
          },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

      let membership;

      if (existingMembership) {
        if (
          existingMembership.status === MEMBERSHIP_STATUS.ACTIVE
        ) {
          throw createError(
            "You are already a member of this organization.",
            409
          );
        }

        if (
          existingMembership.status === MEMBERSHIP_STATUS.SUSPENDED
        ) {
          throw createError(
            "Your organization membership is suspended.",
            403
          );
        }

        // A previously removed member is being invited again.
        // Old role assignments must not grant stale access.
        await MembershipRoleAssignment.update(
          {
            status: ROLE_ASSIGNMENT_STATUS.REVOKED,
            revokedAt: new Date(),
            revokedByUserId: invitation.invitedByUserId,
          },
          {
            where: {
              membershipId: existingMembership.id,
              status: ROLE_ASSIGNMENT_STATUS.ACTIVE,
            },
            transaction,
          }
        );

        existingMembership.status = MEMBERSHIP_STATUS.ACTIVE;
        existingMembership.joinedAt = new Date();
        existingMembership.removedAt = null;

        await existingMembership.save({ transaction });

        membership = existingMembership;
      } else {
        membership = await OrganizationMembership.create(
          {
            organizationId: organization.id,
            userId: actor.userId,
            status: MEMBERSHIP_STATUS.ACTIVE,
            joinedAt: new Date(),
            removedAt: null,
          },
          { transaction }
        );
      }

      await MembershipRoleAssignment.create(
        {
          organizationId: organization.id,
          membershipId: membership.id,
          roleCode: invitation.roleCode,
          scopeType: roleScope.scopeType,
          scopeKey: roleScope.scopeKey,
          branchId: roleScope.branchId,
          departmentId: roleScope.departmentId,
          assignedByUserId: invitation.invitedByUserId,
        },
        { transaction }
      );

      invitation.status = INVITATION_STATUS.ACCEPTED;
      invitation.invitedUserId = actor.userId;
      invitation.acceptedByUserId = actor.userId;
      invitation.acceptedAt = new Date();

      await invitation.save({ transaction });

      await auditLogService.writeAuditLog({
        organizationId: organization.id,
        actorUserId: actor.userId,
        action: AUDIT_ACTION.INVITATION_ACCEPTED,
        entityType: "INVITATION",
        entityId: invitation.id,
        afterData: {
          email: invitation.email,
          roleCode: invitation.roleCode,
          membershipId: membership.id,
          status: invitation.status,
          acceptedAt: invitation.acceptedAt,
        },
        transaction,
      });

      return {
        alreadyAccepted: false,
        organizationId: organization.id,
        membershipId: membership.id,
        roleCode: invitation.roleCode,
        membershipStatus: membership.status,
      };
    }
  );

  if (outcome.expired) {
    throw createError("Invitation has expired.", 410);
  }

  return outcome;
};

const getOrganizationInvitations = async (
  organizationId,
  filters
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    await expirePendingInvitations(
      organizationId,
      transaction
    );

    const {
      page,
      limit,
      status,
      roleCode,
      email,
    } = filters;

    const where = {
      organizationId,
    };

    if (status) {
      where.status = status;
    }

    if (roleCode) {
      where.roleCode = roleCode;
    }

    if (email) {
      where.email = email;
    }

    const offset = (page - 1) * limit;

    const { count, rows } =
      await OrganizationInvitation.findAndCountAll({
        where,
        attributes: [
          "id",
          "organizationId",
          "email",
          "invitedUserId",
          "roleCode",
          "branchId",
          "departmentId",
          "invitedByUserId",
          "status",
          "expiresAt",
          "acceptedAt",
          "acceptedByUserId",
          "revokedAt",
          "revokedByUserId",
          "createdAt",
          "updatedAt",
        ],
        order: [
          ["createdAt", "DESC"],
          ["id", "ASC"],
        ],
        limit,
        offset,
        transaction,
      });

    return {
      items: rows.map(toPublicInvitation),
      pagination: {
        totalItems: count,
        currentPage: page,
        pageSize: limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  });
};

const getOrganizationInvitationById = async (
  organizationId,
  invitationId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    await expirePendingInvitations(
      organizationId,
      transaction
    );

    const invitation = await OrganizationInvitation.findOne({
      where: {
        id: invitationId,
        organizationId,
      },
      transaction,
    });

    if (!invitation) {
      throw createError("Invitation not found.", 404);
    }

    return toPublicInvitation(invitation);
  });
};

const revokeOrganizationInvitation = async (
  organizationId,
  invitationId,
  actorUserId
) => {
  if (!actorUserId) {
    throw createError("Authenticated user required.", 401);
  }

  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    await expirePendingInvitations(
      organizationId,
      transaction
    );

    const invitation = await OrganizationInvitation.findOne({
      where: {
        id: invitationId,
        organizationId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!invitation) {
      throw createError("Invitation not found.", 404);
    }

    // Make repeated revocation requests safe.
    if (invitation.status === INVITATION_STATUS.REVOKED) {
      return {
        alreadyRevoked: true,
        invitation: toPublicInvitation(invitation),
      };
    }

    if (invitation.status === INVITATION_STATUS.ACCEPTED) {
      throw createError(
        "Accepted invitation cannot be revoked. Remove the membership instead.",
        409
      );
    }

    if (invitation.status === INVITATION_STATUS.EXPIRED) {
      throw createError(
        "Expired invitation cannot be revoked.",
        410
      );
    }

    invitation.status = INVITATION_STATUS.REVOKED;
    invitation.revokedAt = new Date();
    invitation.revokedByUserId = actorUserId;

    await invitation.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.INVITATION_REVOKED,
      entityType: "INVITATION",
      entityId: invitation.id,
      beforeData: {
        status: INVITATION_STATUS.PENDING,
      },
      afterData: {
        status: invitation.status,
        revokedAt: invitation.revokedAt,
      },
      transaction,
    });

    return {
      alreadyRevoked: false,
      invitation: toPublicInvitation(invitation),
    };
  });
};

const resendOrganizationInvitation = async (
  organizationId,
  invitationId,
  actorUserId
) => {
  if (!actorUserId) {
    throw createError("Authenticated user required.", 401);
  }

  const rawToken = generateInvitationToken();
  const newTokenHash = hashInvitationToken(rawToken);

  const now = new Date();

  const newExpiresAt = new Date(
    now.getTime() + INVITATION_TTL_MS
  );

  const outcome = await sequelize.transaction(
    async (transaction) => {
      // Maintain the existing lock order:
      // Organization -> Invitation -> Outbox.
      const organization = await getAvailableOrganization(
        organizationId,
        transaction
      );

      const invitation = await OrganizationInvitation.findOne({
        where: {
          id: invitationId,
          organizationId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!invitation) {
        throw createError("Invitation not found.", 404);
      }

      // An expired pending invitation must be marked EXPIRED
      // and committed before returning the expiration error.
      if (
        invitation.status === INVITATION_STATUS.PENDING &&
        invitation.expiresAt <= now
      ) {
        invitation.status = INVITATION_STATUS.EXPIRED;

        await invitation.save({ transaction });

        await OrganizationNotificationOutbox.update(
          {
            status: NOTIFICATION_OUTBOX_STATUS.CANCELLED,
            lockedAt: null,
            lastError: "Invitation has expired.",
          },
          {
            where: {
              invitationId,
              status: {
                [Op.in]: [
                  NOTIFICATION_OUTBOX_STATUS.PENDING,
                  NOTIFICATION_OUTBOX_STATUS.PROCESSING,
                ],
              },
            },
            transaction,
          }
        );

        await auditLogService.writeAuditLog({
          organizationId,
          actorType: "SYSTEM",
          action: AUDIT_ACTION.INVITATION_EXPIRED,
          entityType: "INVITATION",
          entityId: invitation.id,
          beforeData: {
            status: INVITATION_STATUS.PENDING,
          },
          afterData: {
            status: INVITATION_STATUS.EXPIRED,
          },
          transaction,
        });

        return {
          expired: true,
        };
      }

      if (invitation.status === INVITATION_STATUS.EXPIRED) {
        return {
          expired: true,
        };
      }

      if (invitation.status !== INVITATION_STATUS.PENDING) {
        throw createError(
          "Only pending invitations can be resent.",
          409
        );
      }

      // Enforce the resend limit.
      if (invitation.resendCount >= MAX_INVITATION_RESENDS) {
        throw createError(
          "Maximum invitation resend limit reached.",
          429
        );
      }

      // Initial cooldown begins at creation time.
      // Subsequent cooldowns begin at the last resend.
      const lastRequestTime =
        invitation.lastResentAt ||
        invitation.createdAt;

      const elapsedMs =
        now.getTime() -
        new Date(lastRequestTime).getTime();

      if (elapsedMs < INVITATION_RESEND_COOLDOWN_MS) {
        const error = createError(
          "Please wait before resending this invitation.",
          429
        );

        error.retryAfterSeconds = Math.ceil(
          (INVITATION_RESEND_COOLDOWN_MS - elapsedMs) / 1000
        );

        throw error;
      }

      const beforeData = {
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        resendCount: invitation.resendCount,
      };

      // Cancel older events that have not been submitted.
      // The worker also checks the current token hash before submission.
      await OrganizationNotificationOutbox.update(
        {
          status: NOTIFICATION_OUTBOX_STATUS.CANCELLED,
          lockedAt: null,
          lastError: "Superseded by invitation token rotation.",
        },
        {
          where: {
            invitationId,
            status: {
              [Op.in]: [
                NOTIFICATION_OUTBOX_STATUS.PENDING,
                NOTIFICATION_OUTBOX_STATUS.PROCESSING,
              ],
            },
          },
          transaction,
        }
      );

      // Rotate the invitation token.
      // The previous raw token can no longer be accepted.
      invitation.tokenHash = newTokenHash;
      invitation.expiresAt = newExpiresAt;
      invitation.resendCount += 1;
      invitation.lastResentAt = now;

      await invitation.save({ transaction });

      // Save the new encrypted email event in this same transaction.
      await notificationOutboxService.createInvitationEmailOutbox({
        organizationId,
        invitationId: invitation.id,
        recipientEmail: invitation.email,
        organizationName: organization.name,
        roleCode: invitation.roleCode,
        rawToken,
        expiresAt: invitation.expiresAt,
        transaction,
      });

      await auditLogService.writeAuditLog({
        organizationId,
        actorUserId,
        action: AUDIT_ACTION.INVITATION_RESENT,
        entityType: "INVITATION",
        entityId: invitation.id,
        beforeData,
        afterData: {
          status: invitation.status,
          expiresAt: invitation.expiresAt,
          resendCount: invitation.resendCount,
        },
        metadata: {
          tokenRotated: true,
        },
        transaction,
      });

      return {
        invitation,
        expired: false,
      };
    }
  );

  if (outcome.expired) {
    throw createError(
      "Invitation has expired. Create a new invitation.",
      410
    );
  }

  return {
    invitation: toPublicInvitation(outcome.invitation),
    notificationStatus: "PENDING",
  };
};

module.exports = {
  createOrganizationInvitation,
  acceptOrganizationInvitation,
  getOrganizationInvitations,
  getOrganizationInvitationById,
  revokeOrganizationInvitation,
  resendOrganizationInvitation,
};
