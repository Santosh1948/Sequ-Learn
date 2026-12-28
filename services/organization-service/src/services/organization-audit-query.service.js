const {
  Organization,
  OrganizationAuditLog,
} = require("../models");

const ORGANIZATION_STATUS = require(
  "../constants/organization-status"
);

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getOrganizationAuditLogs = async (
  organizationId,
  filters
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

  if (
    organization.status === ORGANIZATION_STATUS.SUSPENDED ||
    organization.status === ORGANIZATION_STATUS.DEACTIVATED
  ) {
    throw createError(
      "Organization is not available.",
      403
    );
  }

  const {
    page,
    limit,
    action,
    entityType,
    actorUserId,
  } = filters;

  const where = {
    organizationId,
  };

  if (action) {
    where.action = action;
  }

  if (entityType) {
    where.entityType = entityType;
  }

  if (actorUserId) {
    where.actorUserId = actorUserId;
  }

  const offset = (page - 1) * limit;

  const { count, rows } =
    await OrganizationAuditLog.findAndCountAll({
      where,
      attributes: [
        "id",
        "organizationId",
        "actorType",
        "actorUserId",
        "action",
        "entityType",
        "entityId",
        "beforeData",
        "afterData",
        "metadata",
        "createdAt",
      ],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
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

module.exports = {
  getOrganizationAuditLogs,
};
