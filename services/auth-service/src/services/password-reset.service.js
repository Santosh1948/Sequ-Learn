const { randomUUID } = require("crypto");
const bcrypt = require("bcrypt");

const { Op } = require("sequelize");

const {
  sequelize,
  User,
  Session,
  RefreshToken,
  AuthAuditLog,
} = require("../models");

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

const PASSWORD_RESET_MESSAGE =
  "If the account is eligible, password reset instructions will be sent.";

const INVALID_OTP_MESSAGE =
  "Invalid or expired password reset code.";

const requestPasswordReset = async (email) => {
  const emailValue =
    typeof email === "string" ? email : email?.email;
  const normalizedEmail = emailValue.trim().toLowerCase();

  const user = await User.findOne({
    where: {
      email: normalizedEmail,
      accountStatus: "ACTIVE",
      isEmailVerified: true,
    },
    attributes: [
      "id",
      "email",
      "firstName",
      "accountStatus",
      "isEmailVerified",
    ],
  });

  // Same response for nonexistent, inactive and ineligible accounts.
  if (!user) {
    return {
      message: PASSWORD_RESET_MESSAGE,
    };
  }

  const otp = generateOtp();
  const otpHash = hashOtp({
    userId: user.id,
    purpose: OTP_PURPOSE.PASSWORD_RESET,
    otp,
  });

  const issueResult = await otpStorage.issueOtpHash({
    userId: user.id,
    purpose: OTP_PURPOSE.PASSWORD_RESET,
    otpHash,
    ttlSeconds: OTP_TTL_SECONDS,
    cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    maxRequests: OTP_MAX_REQUESTS_PER_HOUR,
    hourlyWindowSeconds: OTP_HOURLY_WINDOW_SECONDS,
  });

  if (!issueResult?.issued) {
    return {
      message: PASSWORD_RESET_MESSAGE,
    };
  }

  const idempotencyKey =
    `password-reset:${user.id}:${randomUUID()}`;

  try {
    await notificationClient.sendEmailNotification({
      notificationType: "PASSWORD_RESET",
      recipientEmail: user.email,
      recipientName: user.firstName || "there",
      templateKey: "password-reset",
      idempotencyKey,
      templateData: {
        otp,
        expiresInMinutes: OTP_TTL_SECONDS / 60,
      },
    });
  } catch (error) {
    // Never log the OTP or OTP hash.
    console.error(
      "Password reset notification submission failed.",
      {
        userId: user.id,
        errorType: error.name,
        statusCode: error.statusCode || null,
      }
    );
  }

  return {
    message: PASSWORD_RESET_MESSAGE,
  };
};

const resetPassword = async (
  email,
  submittedOtp,
  newPassword
) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    where: {
      email: normalizedEmail,
      accountStatus: "ACTIVE",
      isEmailVerified: true,
    },
    attributes: [
      "id",
      "email",
      "accountStatus",
      "isEmailVerified",
    ],
  });

  if (!user) {
    const error = new Error(INVALID_OTP_MESSAGE);
    error.statusCode = 400;
    throw error;
  }

  const expectedHash = hashOtp({
    userId: user.id,
    purpose: OTP_PURPOSE.PASSWORD_RESET,
    otp: submittedOtp,
  });

  const otpRecord = await otpStorage.getOtpRecord({
    userId: user.id,
    purpose: OTP_PURPOSE.PASSWORD_RESET,
  });

  if (!otpRecord) {
    const error = new Error(INVALID_OTP_MESSAGE);
    error.statusCode = 400;
    throw error;
  }

  // Hash the new password before consuming the OTP.
  const passwordHash = await bcrypt.hash(newPassword, 12);

  // Atomically verify and consume the OTP.
  const consumed = await otpStorage.consumeOtpIfHashMatches({
    userId: user.id,
    purpose: OTP_PURPOSE.PASSWORD_RESET,
    expectedHash,
  });

  if (!consumed) {
    const attemptResult =
      await otpStorage.recordFailedOtpAttempt({
        userId: user.id,
        purpose: OTP_PURPOSE.PASSWORD_RESET,
        expectedHash: otpRecord.otpHash,
        maxAttempts: OTP_MAX_ATTEMPTS,
      });

    if (attemptResult === -3) {
      const error = new Error(
        "Maximum password reset attempts exceeded. Request a new code."
      );

      error.statusCode = 429;
      throw error;
    }

    const error = new Error(INVALID_OTP_MESSAGE);
    error.statusCode = 400;
    throw error;
  }

  // OTP has now been consumed. Update the password and revoke
  // every session and refresh token in one MySQL transaction.
  return sequelize.transaction(async (transaction) => {
    const currentUser = await User.findByPk(user.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (
      !currentUser ||
      currentUser.accountStatus !== "ACTIVE" ||
      !currentUser.isEmailVerified
    ) {
      const error = new Error(INVALID_OTP_MESSAGE);
      error.statusCode = 400;
      throw error;
    }

    currentUser.passwordHash = passwordHash;

    await currentUser.save({ transaction });

    // Find every session belonging to this user.
    const sessions = await Session.findAll({
      where: {
        userId: user.id,
      },
      attributes: ["id"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    const sessionIds = sessions.map((session) => session.id);

    if (sessionIds.length > 0) {
      const now = new Date();

      await RefreshToken.update(
        {
          revokedAt: now,
        },
        {
          where: {
            sessionId: {
              [Op.in]: sessionIds,
            },
            revokedAt: null,
          },
          transaction,
        }
      );

      await Session.update(
        {
          revokedAt: now,
        },
        {
          where: {
            userId: user.id,
            revokedAt: null,
          },
          transaction,
        }
      );
    }

    await AuthAuditLog.create(
      {
        actorUserId: null,
        targetUserId: currentUser.id,
        action: "PASSWORD_RESET",
        metadata: {
          actorType: "SYSTEM",
          result: "SUCCESS",
        },
      },
      { transaction }
    );

    return {
      userId: currentUser.id,
      passwordReset: true,
      sessionsRevoked: true,
    };
  });
};

module.exports = {
  requestPasswordReset,
  resetPassword,
};
