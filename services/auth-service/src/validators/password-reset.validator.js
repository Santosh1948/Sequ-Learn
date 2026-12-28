const Joi = require("joi");

const requestPasswordResetSchema = Joi.object({
  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(255)
    .required(),
}).required();

const resetPasswordSchema = Joi.object({
  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(255)
    .required(),

  otp: Joi.string()
    .pattern(/^\d{8}$/)
    .required(),

  newPassword: Joi.string()
    .min(8)
    .max(128)
    .required(),
}).required();

module.exports = {
  requestPasswordResetSchema,
  resetPasswordSchema,
};
