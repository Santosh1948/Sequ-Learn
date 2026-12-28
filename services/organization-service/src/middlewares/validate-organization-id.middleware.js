const {
  organizationIdSchema,
} = require("../validators/organization-management.validator");

const validateOrganizationId = (req, res, next) => {
  const { error } = organizationIdSchema.validate(
    req.params
  );

  if (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid organization ID.",
    });
  }

  next();
};

module.exports = validateOrganizationId;