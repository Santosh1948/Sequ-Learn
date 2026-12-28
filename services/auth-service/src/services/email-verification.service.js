const crypto = require("crypto");

const { sequelize, User } = require("../models");

const OTP_PURPOSE = require("../constants/otp-purpose");

const {
  generateOtp,
  hashOtp,
} = require("../utils/otp.util");

const otpStorage = require("./otp-storage.service");

const notificationClient = require(
  "./notification-client.service"
);

const OTP_TTL_SECONDS = 600;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_REQUESTS_PER_HOUR = 5;
const OTP_HOURLY_WINDOW_SECONDS = 3600;

const INVALID_OTP_MESSAGE = "Invalid or expired verification code.";

const GENERIC_REQUEST_MESSAGE =
  "If the account is eligible, verification instructions will be sent.";

const requestEmailVerification = async (email) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    where: {
      email: normalizedEmail,
      accountStatus: "ACTIVE",
      isEmailVerified: false,
    },
    attributes: [
      "id",
      "email",
      "firstName",
      "accountStatus",
      "isEmailVerified",
    ],
  });

  // Do not reveal whether an email belongs to an account.
  if (!user) {
    return {
      message: GENERIC_REQUEST_MESSAGE,
    };
  }

  const otp = generateOtp();
  const otpHash = hashOtp({
    userId: user.id,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    otp,
  });

  const issueResult = await otpStorage.issueOtpHash({
    userId: user.id,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    otpHash,
    ttlSeconds: OTP_TTL_SECONDS,
    cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    maxRequests: OTP_MAX_REQUESTS_PER_HOUR,
    hourlyWindowSeconds: OTP_HOURLY_WINDOW_SECONDS,
  });

  // Cooldown or hourly limit reached.
  // Return the same public response to avoid enumeration.
  if (!issueResult?.issued) {
    return {
      message: GENERIC_REQUEST_MESSAGE,
    };
  }

  // Different OTP issuances get different idempotency keys.
  // Retries for the same issuance must reuse this key.
  const idempotencyKey =
    `email-verification:${user.id}:${crypto.randomUUID()}`;

  try {
    await notificationClient.sendEmailNotification({
      notificationType: "EMAIL_VERIFICATION",
      recipientEmail: user.email,
      recipientName: user.firstName || "there",
      templateKey: "email-verification",
      idempotencyKey,
      templateData: {
        otp,
        expiresInMinutes: OTP_TTL_SECONDS / 60,
      },
    });
  } catch (error) {
    // Do not log OTP, OTP hash, email contents or verification URL.
    console.error(
      "Email verification notification submission failed.",
      {
        userId: user.id,
        errorMessage: error.message,
      }
    );
  }

  return {
    message: GENERIC_REQUEST_MESSAGE,
  };
};

/**
 * Verify submitted OTP and mark the user's email verified.
 */
const verifyEmailOtp = async (email, submittedOtp) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    where: {
      email: normalizedEmail,
      accountStatus: "ACTIVE",
    },
    attributes: [
      "id",
      "email",
      "accountStatus",
      "isEmailVerified",
    ],
  });

  if (!user || user.isEmailVerified) {
    const error = new Error(INVALID_OTP_MESSAGE);
    error.statusCode = 400;
    throw error;
  }

  const expectedHash = hashOtp({
    userId: user.id,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    otp: submittedOtp,
  });

  const otpRecord = await otpStorage.getOtpRecord({
    userId: user.id,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
  });

  if (!otpRecord) {
    const error = new Error(INVALID_OTP_MESSAGE);
    error.statusCode = 400;
    throw error;
  }

  // Redis atomically compares the submitted hash with the stored
  // hash and consumes the record when they match.
  const consumed = await otpStorage.consumeOtpIfHashMatches({
    userId: user.id,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    expectedHash,
  });

  if (!consumed) {
    const attemptResult =
      await otpStorage.recordFailedOtpAttempt({
        userId: user.id,
        purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
        expectedHash: otpRecord.otpHash,
        maxAttempts: OTP_MAX_ATTEMPTS,
      });

    if (attemptResult === -3) {
      const error = new Error(
        "Maximum verification attempts exceeded. Request a new code."
      );

      error.statusCode = 429;
      throw error;
    }

    const error = new Error(INVALID_OTP_MESSAGE);
    error.statusCode = 400;
    throw error;
  }

  // Redis and MySQL cannot participate in one shared transaction.
  // Consume the OTP first, then update the account in MySQL.
  // If the database transaction fails, the user can request a new OTP.
  return sequelize.transaction(async (transaction) => {
    const currentUser = await User.findByPk(user.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (
      !currentUser ||
      currentUser.accountStatus !== "ACTIVE" ||
      currentUser.email !== normalizedEmail
    ) {
      const error = new Error(INVALID_OTP_MESSAGE);
      error.statusCode = 400;
      throw error;
    }

    if (currentUser.isEmailVerified) {
      const error = new Error(
        "Email address is already verified."
      );

      error.statusCode = 409;
      throw error;
    }

    currentUser.isEmailVerified = true;

    await currentUser.save({ transaction });

    return {
      userId: currentUser.id,
      emailVerified: true,
    };
  });
};

module.exports = {
  requestEmailVerification,
  verifyEmailOtp,
};
