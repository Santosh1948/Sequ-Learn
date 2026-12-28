const express = require("express");
const Joi = require("joi");

const auditLogController = require(
  "../controllers/audit-log.controller"
);

const authenticateRequest = require(
  "../middlewares/authenticate-request.middleware"
);

const requireOrganizationMembership = require(
  "../middlewares/require-organization-membership.middleware"
);

const requireOrganizationRole = require(
  "../middlewares/require-organization-role.middleware"
);

const validateAuditLogQuery = require(
  "../middlewares/validate-audit-log-query.middleware"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const router = express.Router({
  mergeParams: true,
});

const validateOrganizationParams = (req, res, next) => {
  const { error } = Joi.string()
    .uuid({ version: "uuidv4" })
    .validate(req.params.organizationId);

  if (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid organization ID.",
    });
  }

  next();
};

router.get(
  "/",
  authenticateRequest,
  validateOrganizationParams,
  requireOrganizationMembership,
  requireOrganizationRole(ORGANIZATION_ROLE.ORG_ADMIN),
  validateAuditLogQuery,
  auditLogController.getOrganizationAuditLogs
);

module.exports = router;
