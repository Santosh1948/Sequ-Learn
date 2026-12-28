const Joi = require("joi");

const INVITATION_STATUS = require(
  "../constants/invitation-status"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const listInvitationsQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1),

  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(20),

  status: Joi.string().valid(
    ...Object.values(INVITATION_STATUS)
  ),

  roleCode: Joi.string().valid(
    ...Object.values(ORGANIZATION_ROLE)
  ),

  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(255),
}).required();

module.exports = {
  listInvitationsQuerySchema,
};