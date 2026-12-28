const auditQueryService = require(
  "../services/organization-audit-query.service"
);

const getOrganizationAuditLogs = async (req, res, next) => {
  try {
    const result =
      await auditQueryService.getOrganizationAuditLogs(
        req.params.organizationId,
        req.validatedQuery
      );

    return res.status(200).json({
      success: true,
      message: "Organization audit logs retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOrganizationAuditLogs,
};
