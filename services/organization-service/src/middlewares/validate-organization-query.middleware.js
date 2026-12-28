const {
  listOrganizationsQuerySchema,
} = require("../validators/organization-management.validator");

const validateOrganizationQuery = (req, res, next) => {
  const { error, value } =
    listOrganizationsQuerySchema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

  if (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid query parameters.",
      errors: error.details.map((detail) => ({
        field: detail.path.join("."),
        message: detail.message,
      })),
    });
  }

  req.validatedQuery = value;
  next();
};

module.exports = validateOrganizationQuery;