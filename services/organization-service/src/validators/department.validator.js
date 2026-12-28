const Joi = require("joi");

const RECORD_STATUS = require("../constants/record-status");

const uuidSchema = Joi.string().uuid({
  version: "uuidv4",
});

const departmentCodeSchema = Joi.string()
  .trim()
  .uppercase()
  .pattern(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/)
  .max(50);

const createDepartmentSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(150)
    .required(),

  code: departmentCodeSchema.required(),

  description: Joi.string()
    .trim()
    .max(500)
    .allow("", null),

  // Null means organization-wide department.
  branchId: uuidSchema.allow(null).default(null),
}).required();

const updateDepartmentSchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(150),

  code: departmentCodeSchema,

  description: Joi.string()
    .trim()
    .max(500)
    .allow("", null),

  branchId: uuidSchema.allow(null),
})
  .min(1)
  .required();

const updateDepartmentStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(RECORD_STATUS))
    .required(),
}).required();

const listDepartmentsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(20),

  status: Joi.string().valid(...Object.values(RECORD_STATUS)),

  search: Joi.string().trim().max(100).allow(""),

  scope: Joi.string()
    .valid("ALL", "ORGANIZATION", "BRANCH")
    .default("ALL"),

  branchId: Joi.when("scope", {
    is: "BRANCH",
    then: uuidSchema.required(),
    otherwise: Joi.forbidden(),
  }),
}).required();

module.exports = {
  createDepartmentSchema,
  updateDepartmentSchema,
  updateDepartmentStatusSchema,
  listDepartmentsQuerySchema,
};