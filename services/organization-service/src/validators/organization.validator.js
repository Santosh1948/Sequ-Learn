
const Joi = require("joi");

const createOrganizationSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).required(),

  slug: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(100)
    .required(),

  legalName: Joi.string().trim().max(200).allow("", null),

  industry: Joi.string().trim().max(100).allow("", null),

  website: Joi.string().trim().uri().max(255).allow("", null),

  contactEmail: Joi.string().trim().email().max(255).allow("", null),
}).required();

module.exports = {
  createOrganizationSchema,
};
