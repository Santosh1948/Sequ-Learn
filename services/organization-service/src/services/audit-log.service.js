const { OrganizationAuditLog } = require("../models");

const writeAuditLog = async ({
  organizationId,
  actorType = "USER",
  actorUserId = null,
  action,
  entityType,
  entityId,
  beforeData = null,
  afterData = null,
  metadata = null,
  transaction,
}) => {
  // Audit writes must share the business transaction.
  if (!transaction) {
    throw new Error(
      "Audit log creation requires a database transaction."
    );
  }

  if (actorType === "USER" && !actorUserId) {
    throw new Error(
      "User ID is required for user audit events."
    );
  }

  if (actorType === "SYSTEM" && actorUserId) {
    throw new Error(
      "System audit events cannot have a user ID."
    );
  }

  return OrganizationAuditLog.create(
    {
      organizationId,
      actorType,
      actorUserId,
      action,
      entityType,
      entityId,
      beforeData,
      afterData,
      metadata,
    },
    { transaction }
  );
};

module.exports = {
  writeAuditLog,
};