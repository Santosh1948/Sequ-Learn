const express = require("express");

const router = express.Router();

const validate = require("../../middlewares/validate.middleware");

const { loginSchema } = require("../../validators/auth.validator");

const invitationController = require("../../controllers/invitation.controller");

const { activateAccountSchema } = require("../../validators/invitation.validator");

const { login , getCurrentUser } = require("../../controllers/auth.controller");

const { loginRateLimiter } = require("../../middlewares/auth-rate-limit.middleware");

const { authenticate } = require("../../middlewares/authenticate.middleware");

router.post(
  "/activate-account",
  validate(activateAccountSchema),
  invitationController.activateAccount
)

router.post(
  "/login",
  loginRateLimiter,
  validate(loginSchema),
  login
)

router.get(
  "/me",
  authenticate,
  getCurrentUser
)

module.exports = router;