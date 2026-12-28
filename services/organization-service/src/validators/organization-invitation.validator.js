const Joi = require("joi");

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const uuidSchema = Joi.string().uuid({
  version: "uuidv4",
});

const createInvitationSchema = Joi.object({
  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(255)
    .required(),

  roleCode: Joi.string()
    .valid(...Object.values(ORGANIZATION_ROLE))
    .required(),

  branchId: uuidSchema.allow(null),

  departmentId: uuidSchema.allow(null),
}).required();

const acceptInvitationSchema = Joi.object({
  token: Joi.string()
    .pattern(/^[A-Za-z0-9_-]{43}$/)
    .required(),
}).required();

module.exports = {
  createInvitationSchema,
  acceptInvitationSchema,
};