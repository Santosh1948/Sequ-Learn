const Joi = require("joi");

const auditLogQuerySchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1),

  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(20),

  action: Joi.string().trim().max(100),

  entityType: Joi.string().trim().max(50),

  actorUserId: Joi.string().uuid({
    version: "uuidv4",
  }),
}).required();

module.exports = {
  auditLogQuerySchema,
};
