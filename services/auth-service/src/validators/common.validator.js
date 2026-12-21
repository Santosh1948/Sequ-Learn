
const Joi = require("joi");

// Common email validation
const emailSchema = Joi.string()
  .trim()
  .lowercase()
  .email()
  .max(254);

// UUID validation
const uuidSchema = Joi.string().guid();

// Password for new accounts
const passwordSchema = Joi.string()
  .min(12)
  .custom((value, helpers) => {
    if (Buffer.byteLength(value, "utf8") > 72) {
      return helpers.error("string.maxBytes");
    }

    return value;
  })
  .messages({
    "string.min": "{{#label}} must contain at least 12 characters",
    "string.maxBytes": "{{#label}} must not exceed 72 UTF-8 bytes"
  });

// Password for login
// Don't impose new password rules on existing credentials.
const loginPasswordSchema = Joi.string()
  .min(1)
  .custom((value, helpers) => {
    if (Buffer.byteLength(value, "utf8") > 72) {
      return helpers.error("string.maxBytes");
    }

    return value;
  })
  .messages({
    "string.maxBytes": "{{#label}} must not exceed 72 UTF-8 bytes"
  });

module.exports = {
  emailSchema,
  uuidSchema,
  passwordSchema,
  loginPasswordSchema
};
