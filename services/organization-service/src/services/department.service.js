
const { Op } = require("sequelize");

const {
  sequelize,
  Organization,
  Branch,
  Department,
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
 * Find organization and check whether it is available.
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
 * Check whether department code already exists
 * within the organization.
 */
const ensureDepartmentCodeAvailable = async ({
  organizationId,
  code,
  excludeDepartmentId,
  transaction,
}) => {
  const where = {
    organizationId,
    code,
  };

  if (excludeDepartmentId) {
    where.id = {
      [Op.ne]: excludeDepartmentId,
    };
  }

  const existingDepartment = await Department.findOne({
    where,
    transaction,
  });

  if (existingDepartment) {
    throw createError(
      "Department code already exists in this organization.",
      409
    );
  }
};

/**
 * Verify that the supplied branch belongs to
 * the same organization and is active.
 *
 * Null branchId means organization-wide department.
 */
const validateBranch = async ({
  organizationId,
  branchId,
  transaction,
}) => {
  if (!branchId) {
    return;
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
};

/**
 * Create department.
 */
const createDepartment = async (
  organizationId,
  data,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    await validateBranch({
      organizationId,
      branchId: data.branchId,
      transaction,
    });

    await ensureDepartmentCodeAvailable({
      organizationId,
      code: data.code,
      transaction,
    });

    const department = await Department.create(
      {
        organizationId,
        branchId: data.branchId || null,
        name: data.name,
        code: data.code,
        description: data.description || null,
        status: RECORD_STATUS.ACTIVE,
      },
      { transaction }
    );

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.DEPARTMENT_CREATED,
      entityType: "DEPARTMENT",
      entityId: department.id,
      afterData: {
        name: department.name,
        code: department.code,
        branchId: department.branchId,
        status: department.status,
      },
      transaction,
    });

    return department;
  });
};

/**
 * Retrieve one department belonging to an organization.
 */
const getDepartmentById = async (
  organizationId,
  departmentId
) => {
  const department = await Department.findOne({
    where: {
      id: departmentId,
      organizationId,
    },
  });

  if (!department) {
    throw createError("Department not found.", 404);
  }

  return department;
};

/**
 * List departments with pagination and filters.
 */
const getDepartments = async (organizationId, filters) => {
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
    scope,
    branchId,
  } = filters;

  const where = {
    organizationId,
  };

  if (status) {
    where.status = status;
  }

  if (scope === "ORGANIZATION") {
    where.branchId = null;
  }

  if (scope === "BRANCH") {
    await validateBranch({
      organizationId,
      branchId,
    });

    where.branchId = branchId;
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

  const { count, rows } = await Department.findAndCountAll({
    where,
    attributes: [
      "id",
      "organizationId",
      "branchId",
      "name",
      "code",
      "description",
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
 * Update department details.
 *
 * branchId may be changed to another active branch,
 * or set to null for an organization-wide department.
 */
const updateDepartment = async (
  organizationId,
  departmentId,
  data,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    const department = await Department.findOne({
      where: {
        id: departmentId,
        organizationId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!department) {
      throw createError("Department not found.", 404);
    }

    const beforeData = {
      name: department.name,
      code: department.code,
      description: department.description,
      branchId: department.branchId,
    };

    if (data.branchId !== undefined) {
      await validateBranch({
        organizationId,
        branchId: data.branchId,
        transaction,
      });

      department.branchId = data.branchId;
    }

    if (
      data.code !== undefined &&
      data.code !== department.code
    ) {
      await ensureDepartmentCodeAvailable({
        organizationId,
        code: data.code,
        excludeDepartmentId: departmentId,
        transaction,
      });

      department.code = data.code;
    }

    if (data.name !== undefined) {
      department.name = data.name;
    }

    if (data.description !== undefined) {
      department.description = data.description;
    }

    await department.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.DEPARTMENT_UPDATED,
      entityType: "DEPARTMENT",
      entityId: department.id,
      beforeData,
      afterData: {
        name: department.name,
        code: department.code,
        description: department.description,
        branchId: department.branchId,
      },
      transaction,
    });

    return department;
  });
};

/**
 * Activate or deactivate department.
 */
const updateDepartmentStatus = async (
  organizationId,
  departmentId,
  status,
  actorUserId
) => {
  return sequelize.transaction(async (transaction) => {
    await getAvailableOrganization(
      organizationId,
      transaction
    );

    const department = await Department.findOne({
      where: {
        id: departmentId,
        organizationId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!department) {
      throw createError("Department not found.", 404);
    }

    // Do not activate a department under an inactive branch.
    if (
      status === RECORD_STATUS.ACTIVE &&
      department.branchId
    ) {
      await validateBranch({
        organizationId,
        branchId: department.branchId,
        transaction,
      });
    }

    const previousStatus = department.status;

    department.status = status;

    await department.save({ transaction });

    await auditLogService.writeAuditLog({
      organizationId,
      actorUserId,
      action: AUDIT_ACTION.DEPARTMENT_STATUS_UPDATED,
      entityType: "DEPARTMENT",
      entityId: department.id,
      beforeData: {
        status: previousStatus,
      },
      afterData: {
        status: department.status,
      },
      transaction,
    });

    return department;
  });
};

module.exports = {
  createDepartment,
  getDepartmentById,
  getDepartments,
  updateDepartment,
  updateDepartmentStatus,
};
