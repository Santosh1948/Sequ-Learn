
const Joi = require("joi");

const {
  emailSchema,
  loginPasswordSchema
} = require("./common.validator");

const loginSchema = Joi.object({
  email: emailSchema.required(),

  password: loginPasswordSchema.required()
})
  .required()
  .unknown(false);

module.exports = {
  loginSchema
};
