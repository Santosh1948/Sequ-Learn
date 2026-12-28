const passwordResetService = require(
  "../services/password-reset.service"
);

const requestPasswordReset = async (req, res, next) => {
  try {
    const result =
      await passwordResetService.requestPasswordReset(
        req.validated.body.email
      );

    return res.status(202).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const result = await passwordResetService.resetPassword(
      req.validated.body.email,
      req.validated.body.otp,
      req.validated.body.newPassword
    );

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in again.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  requestPasswordReset,
  resetPassword,
};
