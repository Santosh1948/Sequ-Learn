const Joi = require("joi");

const ORGANIZATION_STATUS = require(
  "../constants/organization-status"
);

const uuidSchema = Joi.string().uuid({
  version: "uuidv4",
});

const listOrganizationsQuerySchema = Joi.object({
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
    ...Object.values(ORGANIZATION_STATUS)
  ),

  search: Joi.string()
    .trim()
    .max(100)
    .allow(""),
}).required();

const updateOrganizationSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(150),

  legalName: Joi.string()
    .trim()
    .max(200)
    .allow("", null),

  industry: Joi.string()
    .trim()
    .max(100)
    .allow("", null),

  website: Joi.string()
    .trim()
    .uri()
    .max(255)
    .allow("", null),

  contactEmail: Joi.string()
    .trim()
    .email()
    .max(255)
    .allow("", null),
})
  .min(1)
  .required();

const updateOrganizationStatusSchema = Joi.object({
  status: Joi.string()
    .valid(
      ORGANIZATION_STATUS.ACTIVE,
      ORGANIZATION_STATUS.SUSPENDED,
      ORGANIZATION_STATUS.DEACTIVATED
    )
    .required(),
}).required();

const organizationIdSchema = Joi.object({
  organizationId: uuidSchema.required(),
});

module.exports = {
  listOrganizationsQuerySchema,
  updateOrganizationSchema,
  updateOrganizationStatusSchema,
  organizationIdSchema,
};