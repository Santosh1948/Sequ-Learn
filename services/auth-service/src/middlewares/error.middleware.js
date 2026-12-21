
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Log unexpected server errors
  if (statusCode >= 500) {
    console.error(err);
  }

  const response = {
    success: false,

    code: err.code || (
      statusCode === 500
        ? "INTERNAL_SERVER_ERROR"
        : "REQUEST_ERROR"
    ),

    message:
      statusCode === 500
        ? "Internal server error"
        : err.message || "Request failed"
  };

  // Include safe field-level validation errors
  if (err.details && statusCode === 400) {
    response.errors = err.details;
  }

  // Show stack only during development
  if (process.env.NODE_ENV === "development" && statusCode >= 500) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};

module.exports = errorHandler;
