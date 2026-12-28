const Joi = require("joi");

const MEMBERSHIP_STATUS = require(
  "../constants/membership-status"
);

const ORGANIZATION_ROLE = require(
  "../constants/organization-role"
);

const listMembersQuerySchema = Joi.object({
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
    ...Object.values(MEMBERSHIP_STATUS)
  ),

  roleCode: Joi.string().valid(
    ...Object.values(ORGANIZATION_ROLE)
  ),
}).required();

module.exports = {
  listMembersQuerySchema,
};