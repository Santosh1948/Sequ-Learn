const errorHandler = (error, req, res, next) => {
  let statusCode = error.statusCode || 500;
  let message = error.message || "Internal server error.";

  // Handle duplicate database records, such as an existing slug.
  if (error.name === "SequelizeUniqueConstraintError") {
    statusCode = 409;
    message = "A record with these details already exists.";
  }

  if (statusCode >= 500) {
    console.error(error);

    // Do not expose internal errors to clients.
    message = "Internal server error.";
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;