const Joi = require("joi");

const validateRoleAssignmentParams = (req, res, next) => {
  const schema = Joi.object({
    organizationId: Joi.string()
      .uuid({ version: "uuidv4" })
      .required(),

    membershipId: Joi.string()
      .uuid({ version: "uuidv4" })
      .required(),

    assignmentId: Joi.string()
      .uuid({ version: "uuidv4" }),
  });

  const { error } = schema.validate(req.params);

  if (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid route parameters.",
      errors: error.details.map((detail) => ({
        field: detail.path.join("."),
        message: detail.message,
      })),
    });
  }

  next();
};

module.exports = validateRoleAssignmentParams;