const { Op } = require("sequelize");

const {
  sequelize,
  Organization,
  Branch,
} = require("../models");

const ORGANIZATION_STATUS = require(
  "../constants/organization-status"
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
 * Find an organization and verify that it is available.
 * PENDING_SETUP organizations can create branches during onboarding.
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
 * Check whether another branch already uses this code.
 */
const ensureBranchCodeAvailable = async ({
  organizationId,
  code,
  excludeBranchId,
  transaction,
}) => {
  const where = {
    organizationId,
    code,
  };

  if (excludeBranchId) {
    where.id = {
      [Op.ne]: excludeBranchId,
    };
  }

  const existingBranch = await Branch.findOne({
    where,
    transaction,
  });

  if (existingBranch) {
    throw createError(
      "Branch code already exists in this organization.",
      409
    );
  }
};

/**
 * Ensure an organization has no other head office.
 */
const ensureHeadOfficeAvailable = async ({
  organizationId,
  excludeBranchId,
  transaction,
}) => {
  const where = {
    organizationId,
    isHeadOffice: true,
    status: RECORD_STATUS.ACTIVE,
  };

  if (excludeBranchId) {
    where.id = {
      [Op.ne]: excludeBranchId,
    };
  }

  const existingHeadOffice = await Branch.findOne({
    where,
    transaction,
  });

  if (existingHeadOffice) {
    throw createError(
      "An active head office already exists for this organization.",
      409
    );
  }
};

/**
 * Create a new branch.
 */
const createBranch = async (
  organizationId,
  data,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    await ensureBranchCodeAvailable({
      organizationId,
      code: data.code,
      transaction,
    });

    const isHeadOffice = data.isHeadOffice ?? false;

    if (isHeadOffice) {
      await ensureHeadOfficeAvailable({
        organizationId,
        transaction,
      });
    }

    const branch = await Branch.create(
      {
        organizationId,
        name: data.name,
        code: data.code,
        isHeadOffice,
        status: RECORD_STATUS.ACTIVE,
      },
      { transaction }
    );

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.BRANCH_CREATED,
      entityType: "BRANCH",
      entityId: branch.id,
      afterData: {
        name: branch.name,
        code: branch.code,
        isHeadOffice: branch.isHeadOffice,
        status: branch.status,
      },
      transaction,
    });

    return branch;
  });
};

/**
 * Retrieve one branch belonging to the organization.
 */
const getBranchById = async (organizationId, branchId) => {
  const branch = await Branch.findOne({
    where: {
      id: branchId,
      organizationId,
    },
  });

  if (!branch) {
    throw createError("Branch not found.", 404);
  }

  return branch;
};

/**
 * Retrieve branches with pagination and optional filters.
 */
const getBranches = async (organizationId, filters) => {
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
    status,
    search,
  } = filters;

  const where = {
    organizationId,
  };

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
        code: {
          [Op.like]: `%${search}%`,
        },
      },
    ];
  }

  const offset = (page - 1) * limit;

  const { count, rows } = await Branch.findAndCountAll({
    where,
    attributes: [
      "id",
      "organizationId",
      "name",
      "code",
      "isHeadOffice",
      "status",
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

/**
 * Update branch details.
 */
const updateBranch = async (
  organizationId,
  branchId,
  data,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    const branch = await Branch.findOne({
      where: {
        id: branchId,
        organizationId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!branch) {
      throw createError("Branch not found.", 404);
    }

    const beforeData = {
      name: branch.name,
      code: branch.code,
      isHeadOffice: branch.isHeadOffice,
    };

    if (data.code && data.code !== branch.code) {
      await ensureBranchCodeAvailable({
        organizationId,
        code: data.code,
        excludeBranchId: branchId,
        transaction,
      });

      branch.code = data.code;
    }

    if (data.name !== undefined) {
      branch.name = data.name;
    }

    if (
      data.isHeadOffice === true &&
      !branch.isHeadOffice
    ) {
      await ensureHeadOfficeAvailable({
        organizationId,
        excludeBranchId: branchId,
        transaction,
      });
    }

    if (data.isHeadOffice !== undefined) {
      branch.isHeadOffice = data.isHeadOffice;
    }

    await branch.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.BRANCH_UPDATED,
      entityType: "BRANCH",
      entityId: branch.id,
      beforeData,
      afterData: {
        name: branch.name,
        code: branch.code,
        isHeadOffice: branch.isHeadOffice,
      },
      transaction,
    });

    return branch;
  });
};

/**
 * Activate or deactivate a branch.
 */
const updateBranchStatus = async (
  organizationId,
  branchId,
  status,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    const branch = await Branch.findOne({
      where: {
        id: branchId,
        organizationId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!branch) {
      throw createError("Branch not found.", 404);
    }

    if (
      status === RECORD_STATUS.INACTIVE &&
      branch.isHeadOffice
    ) {
      throw createError(
        "Assign another head office before deactivating this branch.",
        409
      );
    }

    const previousStatus = branch.status;

    branch.status = status;

    await branch.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.BRANCH_STATUS_UPDATED,
      entityType: "BRANCH",
      entityId: branch.id,
      beforeData: {
        status: previousStatus,
      },
      afterData: {
        status: branch.status,
      },
      transaction,
    });

    return branch;
  });
};

module.exports = {
  createBranch,
  getBranchById,
  getBranches,
  updateBranch,
  updateBranchStatus,
};