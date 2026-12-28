const express = require("express");

const router = express.Router();

const validate = require("../../middlewares/validate.middleware");

const { loginSchema } = require("../../validators/auth.validator");

const invitationController = require("../../controllers/invitation.controller");

const { activateAccountSchema } = require("../../validators/invitation.validator");

const { login , getCurrentUser } = require("../../controllers/auth.controller");

const {
    loginRateLimiter,
    forgotPasswordRateLimiter
} = require("../../middlewares/auth-rate-limit.middleware");

const { authenticate } = require("../../middlewares/authenticate.middleware");

const { refreshAccessToken } = require("../../controllers/auth.controller");

const { logout, logoutAll } = require("../../controllers/auth.controller");

const { authorize, requirePlatformRole } = require("../../middlewares/authorize.middleware");

const { changePassword , forgotPassword } = require("../../controllers/password.controller");

const {
    changePasswordSchema,
    forgotPasswordSchema
} = require("../../validators/password.validator");

const emailVerificationController = require(
    "../../controllers/email-verification.controller"
);

const {
    requestEmailVerificationSchema,
    verifyEmailOtpSchema
} = require("../../validators/email-verification.validator");

const passwordResetController = require(
    "../../controllers/password-reset.controller"
);

const {
    requestPasswordResetSchema,
    resetPasswordSchema
} = require("../../validators/password-reset.validator");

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

router.post(
  "/refresh", 
  refreshAccessToken
);

router.post(
    "/logout",
    authenticate,
    logout
);

router.post(
    "/logout-all",
    authenticate,
    logoutAll
);

router.patch(
    "/change-password",
    authenticate,
    validate(changePasswordSchema, "body"),
    changePassword
);

router.post(
    "/forgot-password",
    forgotPasswordRateLimiter,
    validate(requestPasswordResetSchema, "body"),
    passwordResetController.requestPasswordReset
);

router.post(
    "/reset-password",
    forgotPasswordRateLimiter,
    validate(resetPasswordSchema, "body"),
    passwordResetController.resetPassword
);

router.post(
    "/email-verification/request",
    forgotPasswordRateLimiter,
    validate(requestEmailVerificationSchema, "body"),
    emailVerificationController.requestEmailVerification
);

router.post(
    "/email-verification/verify",
    forgotPasswordRateLimiter,
    validate(verifyEmailOtpSchema, "body"),
    emailVerificationController.verifyEmailOtp
);

if (process.env.NODE_ENV === "development") {

    router.get(
        "/rbac-test",
        authenticate,
        authorize("roles.permissions.read"),
        (req, res) => {
            return res.status(200).json({
                success: true,
                message: "RBAC authorization successful.",
                data: {
                    userId: req.auth.userId,
                    roles: req.authz.roles.map(
                        role => role.code
                    ),
                    permissions: req.authz.permissionKeys
                }
            });
        }
    );

    router.patch(
        "/rbac-test/platform-policy",
        authenticate,
        requirePlatformRole("SUPER_ADMIN"),
        authorize("roles.permissions.update"),
        (req, res) => {
            return res.status(200).json({
                success: true,
                message: "Platform permission policy access granted."
            });
        }
    );

}

module.exports = router;