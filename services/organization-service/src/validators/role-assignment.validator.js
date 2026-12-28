const Joi = require("joi");

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const uuidSchema = Joi.string().uuid({
  version: "uuidv4",
});

const roleAssignmentSchema = Joi.object({
  roleCode: Joi.string()
    .valid(...Object.values(ORGANIZATION_ROLE))
    .required(),

  branchId: uuidSchema.allow(null),

  departmentId: uuidSchema.allow(null),
}).required();

const listRoleAssignmentsQuerySchema = Joi.object({
  includeRevoked: Joi.boolean().default(false),
}).required();

module.exports = {
  roleAssignmentSchema,
  listRoleAssignmentsQuerySchema,
};
