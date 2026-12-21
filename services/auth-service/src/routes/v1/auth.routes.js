const express = require("express");

const router = express.Router();

const validate = require("../../middlewares/validate.middleware");

const { loginSchema } = require("../../validators/auth.validator");

// Controller will be implemented in our login lesson.
const authController = require("../../controllers/auth.controller");

router.post(
  "/login",
  validate(loginSchema),
  authController.login
);

module.exports = router;