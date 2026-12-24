const Joi = require("joi");

const ACCOUNT_STATUS = require("../constants/account-status");

const userIdParamsSchema = Joi.object({
    userId: Joi.string()
        .guid()
        .required()
}).unknown(false);

const listUsersQuerySchema = Joi.object({
    search: Joi.string()
        .trim()
        .min(1)
        .max(100)
        .optional(),

    accountStatus: Joi.string()
        .valid(...Object.values(ACCOUNT_STATUS))
        .optional(),

    page: Joi.number()
        .integer()
        .min(1)
        .default(1),

    limit: Joi.number()
        .integer()
        .min(1)
        .max(100)
        .default(20)
}).unknown(false);

const accountActionSchema = Joi.object({
    reason: Joi.string()
        .trim()
        .min(5)
        .max(500)
        .required()
}).unknown(false);

module.exports = {
    userIdParamsSchema,
    listUsersQuerySchema,
    accountActionSchema
};