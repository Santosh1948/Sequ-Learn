const Joi = require("joi");

const requestEmailVerificationSchema = Joi.object({
  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(255)
    .required(),
}).required();

const verifyEmailOtpSchema = Joi.object({
  email: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(255)
    .required(),

  otp: Joi.string()
    .pattern(/^\d{8}$/)
    .required(),
}).required();

module.exports = {
  requestEmailVerificationSchema,
  verifyEmailOtpSchema,
};
