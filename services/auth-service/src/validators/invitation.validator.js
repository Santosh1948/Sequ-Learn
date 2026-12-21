
const Joi = require("joi");

const {
  emailSchema,
  uuidSchema,
  passwordSchema
} = require("./common.validator");

// Employee activates an invited account
const activateAccountSchema = Joi.object({
  token: Joi.string()
    .hex()
    .length(64)
    .required(),

  password: passwordSchema.required(),

  confirmPassword: Joi.string()
    .valid(Joi.ref("password"))
    .required()
    .messages({
      "any.only": "Passwords do not match"
    })
})
  .required()
  .unknown(false);

// Request another invitation email
const resendActivationSchema = Joi.object({
  invitationId: uuidSchema.required(),

  email: emailSchema.required()
})
  .required()
  .unknown(false);

module.exports = {
  activateAccountSchema,
  resendActivationSchema
};
