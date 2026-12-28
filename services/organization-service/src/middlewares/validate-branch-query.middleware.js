const {
  listBranchesQuerySchema,
} = require("../validators/branch.validator");

const validateBranchQuery = (req, res, next) => {
  const { error, value } = listBranchesQuerySchema.validate(
    req.query,
    {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    }
  );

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

module.exports = validateBranchQuery;