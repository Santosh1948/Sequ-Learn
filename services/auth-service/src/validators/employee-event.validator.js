
const Joi = require("joi");

const {
  emailSchema,
  uuidSchema
} = require("./common.validator");

const employeeOnboardedSchema = Joi.object({
  eventId: uuidSchema.required(),

  eventType: Joi.string()
    .valid("employee.onboarded")
    .required(),

  eventVersion: Joi.number()
    .integer()
    .valid(1)
    .required(),

  occurredAt: Joi.date()
    .iso()
    .required(),

  data: Joi.object({
    employeeId: uuidSchema.required(),

    organizationId: uuidSchema.required(),

    firstName: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .required(),

    lastName: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .required(),

    email: emailSchema.required(),

    invitedByUserId: uuidSchema
      .allow(null)
      .required()
  })
    .required()
    .unknown(false)
})
  .required()
  .unknown(false);

module.exports = {
  employeeOnboardedSchema
};
