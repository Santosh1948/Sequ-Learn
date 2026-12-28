const emailVerificationService = require(
  "../services/email-verification.service"
);

const requestEmailVerification = async (req, res, next) => {
  try {
    const result =
      await emailVerificationService.requestEmailVerification(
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

const verifyEmailOtp = async (req, res, next) => {
  try {
    const result = await emailVerificationService.verifyEmailOtp(
      req.validated.body.email,
      req.validated.body.otp
    );

    return res.status(200).json({
      success: true,
      message: "Email verified successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  requestEmailVerification,
  verifyEmailOtp,
};
