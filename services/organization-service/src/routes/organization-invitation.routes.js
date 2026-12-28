const express = require("express");
const Joi = require("joi");

const authenticateRequest = require(
  "../middlewares/authenticate-request.middleware"
);

const validateRequest = require(
  "../middlewares/validate-request.middleware"
);

const {
  createInvitationSchema,
  acceptInvitationSchema,
} = require("../validators/organization-invitation.validator");

const invitationController = require(
  "../controllers/organization-invitation.controller"
);

const router = express.Router();

const validateOrganizationId = (req, res, next) => {
  const { error } = Joi.string()
    .uuid({ version: "uuidv4" })
    .validate(req.params.organizationId);

  if (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid organization ID.",
    });
  }

  next();
};

// Create invitation for an organization.
router.post(
  "/organizations/:organizationId/invitations",
  authenticateRequest,
  validateOrganizationId,
  validateRequest(createInvitationSchema),
  invitationController.createInvitation
);

// Accept invitation using authenticated identity.
router.post(
  "/invitations/accept",
  authenticateRequest,
  validateRequest(acceptInvitationSchema),
  invitationController.acceptInvitation
);

module.exports = router;