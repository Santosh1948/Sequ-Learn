
const validate = (schema, source = "body") => {
  const allowedSources = ["body", "params", "query"];

  if (!allowedSources.includes(source)) {
    throw new Error(`Unsupported validation source: ${source}`);
  }

  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      allowUnknown: false,
      convert: true
    });

    if (error) {
      const validationError = new Error(
        "Request validation failed"
      );

      validationError.statusCode = 400;
      validationError.code = "VALIDATION_ERROR";

      validationError.details = error.details.map(detail => ({
        field: detail.path.join(".") || source,
        message: detail.message,
        type: detail.type
      }));

      return next(validationError);
    }

    // Store validated and normalized data separately.
    req.validated = req.validated || {};
    req.validated[source] = value;

    next();
  };
};

module.exports = validate;
