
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

const auditLogService = require("./audit-log.service");

const AUDIT_ACTION = require("../constants/audit-action");

const ORGANIZATION_STATUS = require("../constants/organization-status");

/**
 * Create a new organization.
 *
 * actorUserId must come from a verified authentication context,
 * never directly from the request body.
 */
const createOrganization = async (data, actorUserId) => {
  if (!actorUserId) {
    const error = new Error("Authenticated user is required.");
    error.statusCode = 401;
    throw error;
  }

  return sequelize.transaction(async (transaction) => {
    const organization = await Organization.create(
      {
        name: data.name,
        slug: data.slug,
        legalName: data.legalName || null,
        industry: data.industry || null,
        website: data.website || null,
        contactEmail: data.contactEmail || null,
        status: ORGANIZATION_STATUS.PENDING_SETUP,
        createdByUserId: actorUserId,
      },
      { transaction }
    );

    await auditLogService.writeAuditLog({
      organizationId: organization.id,
      actorUserId,
      action: AUDIT_ACTION.ORGANIZATION_CREATED,
      entityType: "ORGANIZATION",
      entityId: organization.id,
      afterData: {
        name: organization.name,
        slug: organization.slug,
        status: organization.status,
      },
      transaction,
    });

    return organization;
  });
};

/**
 * Retrieve one organization by ID.
 */
const getOrganizationById = async (organizationId) => {
  const organization = await Organization.findByPk(organizationId);

  if (!organization) {
    const error = new Error("Organization not found.");
    error.statusCode = 404;
    throw error;
  }

  return organization;
};

const getOrganizations = async (filters) => {
  const {
    page,
    limit,
    status,
    search,
  } = filters;

  const where = {};

  if (status) {
    where.status = status;
  }

  if (search) {
    where[Op.or] = [
      {
        name: {
          [Op.like]: `%${search}%`,
        },
      },
      {
        slug: {
          [Op.like]: `%${search}%`,
        },
      },
      {
        legalName: {
          [Op.like]: `%${search}%`,
        },
      },
    ];
  }

  const offset = (page - 1) * limit;

  const { count, rows } = await Organization.findAndCountAll({
    where,
    attributes: [
      "id",
      "name",
      "slug",
      "legalName",
      "industry",
      "website",
      "contactEmail",
      "status",
      "createdByUserId",
      "createdAt",
      "updatedAt",
    ],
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

const updateOrganization = async (
  organizationId,
  data,
  actorUserId
) => {
  if (!actorUserId) {
    const error = new Error("Authenticated user required.");
    error.statusCode = 401;
    throw error;
  }

  return sequelize.transaction(async (transaction) => {
    const organization = await Organization.findByPk(
      organizationId,
      {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }
    );

    if (!organization) {
      const error = new Error("Organization not found.");
      error.statusCode = 404;
      throw error;
    }

    if (organization.status === ORGANIZATION_STATUS.DEACTIVATED) {
      const error = new Error(
        "Deactivated organizations cannot be updated."
      );

      error.statusCode = 409;
      throw error;
    }

    const fields = [
      "name",
      "legalName",
      "industry",
      "website",
      "contactEmail",
    ];

    const beforeData = {};
    const afterData = {};
    let hasChanges = false;

    for (const field of fields) {
      if (data[field] === undefined) {
        continue;
      }

      const currentValue = organization[field];

      if (currentValue !== data[field]) {
        beforeData[field] = currentValue;
        organization[field] = data[field];
        afterData[field] = data[field];
        hasChanges = true;
      }
    }

    // Avoid creating unnecessary audit records for no-op updates.
    if (!hasChanges) {
      return organization;
    }

    await organization.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.ORGANIZATION_UPDATED,
      entityType: "ORGANIZATION",
      entityId: organization.id,
      beforeData,
      afterData,
      transaction,
    });

    return organization;
  });
};

const hasActiveOrganizationAdmin = async (
  organizationId,
  transaction
) => {
  const assignment = await MembershipRoleAssignment.findOne({
    where: {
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
        attributes: ["id"],
        required: true,
        where: {
          organizationId,
          status: MEMBERSHIP_STATUS.ACTIVE,
        },
      },
    ],
    transaction,
  });

  return Boolean(assignment);
};

const updateOrganizationStatus = async (
  organizationId,
  targetStatus,
  actorUserId
) => {
  if (!actorUserId) {
    const error = new Error("Authenticated user required.");
    error.statusCode = 401;
    throw error;
  }

  return sequelize.transaction(async (transaction) => {
    const organization = await Organization.findByPk(
      organizationId,
      {
        transaction,
        lock: transaction.LOCK.UPDATE,
      }
    );

    if (!organization) {
      const error = new Error("Organization not found.");
      error.statusCode = 404;
      throw error;
    }

    const currentStatus = organization.status;

    // Make repeated requests idempotent.
    if (currentStatus === targetStatus) {
      return {
        organization,
        changed: false,
      };
    }

    if (currentStatus === ORGANIZATION_STATUS.DEACTIVATED) {
      const error = new Error(
        "Deactivated organizations cannot change status."
      );

      error.statusCode = 409;
      throw error;
    }

    if (targetStatus === ORGANIZATION_STATUS.ACTIVE) {
      const canActivate = [
        ORGANIZATION_STATUS.PENDING_SETUP,
        ORGANIZATION_STATUS.SUSPENDED,
      ].includes(currentStatus);

      if (!canActivate) {
        const error = new Error(
          "Invalid organization activation transition."
        );

        error.statusCode = 409;
        throw error;
      }

      const hasAdmin = await hasActiveOrganizationAdmin(
        organizationId,
        transaction
      );

      if (!hasAdmin) {
        const error = new Error(
          "An active organization-level ORG_ADMIN is required before activation."
        );

        error.statusCode = 409;
        throw error;
      }
    } else if (
      targetStatus === ORGANIZATION_STATUS.SUSPENDED
    ) {
      if (currentStatus !== ORGANIZATION_STATUS.ACTIVE) {
        const error = new Error(
          "Only active organizations can be suspended."
        );

        error.statusCode = 409;
        throw error;
      }
    } else if (
      targetStatus === ORGANIZATION_STATUS.DEACTIVATED
    ) {
      // Any non-deactivated organization can be deactivated.
    } else {
      const error = new Error(
        "Unsupported organization status transition."
      );

      error.statusCode = 400;
      throw error;
    }

    organization.status = targetStatus;

    await organization.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.ORGANIZATION_STATUS_UPDATED,
      entityType: "ORGANIZATION",
      entityId: organization.id,
      beforeData: {
        status: currentStatus,
      },
      afterData: {
        status: organization.status,
      },
      transaction,
    });

    return {
      organization,
      changed: true,
    };
  });
};

module.exports = {
  createOrganization,
  getOrganizationById,
  getOrganizations,
  updateOrganization,
  updateOrganizationStatus,
};
