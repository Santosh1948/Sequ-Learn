const Joi = require("joi");

const transferOrganizationAdminSchema = Joi.object({
  targetMembershipId: Joi.string()
    .uuid({ version: "uuidv4" })
    .required(),
}).required();

module.exports = {
  transferOrganizationAdminSchema,
};
