const express = require("express");

const requireOrganizationService = require(
  "../middlewares/require-organization-service.middleware"
);

// Import your existing JWT authentication middleware.
// Adjust this path to match your actual Auth Service filename.
const authenticate = require(
  "../middlewares/authenticate.middleware"
);

const internalAuthController = require(
  "../controllers/internal-auth.controller"
);

const router = express.Router();

router.post(
  "/introspect",
  requireOrganizationService,
  authenticate,
  internalAuthController.introspectToken
);

module.exports = router;