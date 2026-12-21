
const Joi = require("joi");

const {
  emailSchema,
  passwordSchema,
  loginPasswordSchema
} = require("./common.validator");

// Forgot password
const forgotPasswordSchema = Joi.object({
  email: emailSchema.required()
})
  .required()
  .unknown(false);

// Reset password using email OTP
const resetPasswordSchema = Joi.object({
  email: emailSchema.required(),

  otp: Joi.string()
    .pattern(/^[0-9]{6}$/)
    .required(),

  newPassword: passwordSchema.required(),

  confirmNewPassword: Joi.string()
    .valid(Joi.ref("newPassword"))
    .required()
    .messages({
      "any.only": "New passwords do not match"
    })
})
  .required()
  .unknown(false);

// Change password for authenticated user
const changePasswordSchema = Joi.object({
  currentPassword: loginPasswordSchema.required(),

  newPassword: passwordSchema
    .invalid(Joi.ref("currentPassword"))
    .required()
    .messages({
      "any.invalid": "New password must differ from current password"
    }),

  confirmNewPassword: Joi.string()
    .valid(Joi.ref("newPassword"))
    .required()
    .messages({
      "any.only": "New passwords do not match"
    })
})
  .required()
  .unknown(false);

module.exports = {
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema
};
