const Joi = require("joi");

const roleIdParamsSchema = Joi.object({
    roleId: Joi.string()
        .guid()
        .required()
}).unknown(false);

const permissionKeySchema = Joi.string()
    .pattern(/^[a-z][a-z0-9_.-]{1,127}$/);

const updateRolePermissionsSchema = Joi.object({
    permissionKeys: Joi.array()
        .items(permissionKeySchema)
        .unique()
        .max(200)
        .required()
}).unknown(false);

module.exports = {
    roleIdParamsSchema,
    updateRolePermissionsSchema
};