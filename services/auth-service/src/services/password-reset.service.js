const {
    User,
    AuthAuditLog
} = require("../models");

const ACCOUNT_STATUS = require("../constants/account-status");

const OTP_PURPOSE = require("../constants/otp-purpose");

const {
    generateOtp,
    hashOtp
} = require("../utils/otp.util");

const {
    OTP_TTL_SECONDS,
    OTP_REQUEST_COOLDOWN_SECONDS,
    OTP_MAX_REQUESTS_PER_HOUR,
    OTP_HOURLY_WINDOW_SECONDS
} = require("../config/password-reset.config");

const {
    issueOtpHash,
    deleteOtpIfHashMatches
} = require("./otp-storage.service");

const createServiceError = (statusCode, code, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
};

const GENERIC_RESPONSE = {
    accepted: true
};

const requestPasswordReset = async ({
    email,
    ipAddress
}) => {
    // No delivery provider is connected yet.
    // Do not issue undeliverable OTPs outside development.
    if (process.env.NODE_ENV !== "development") {
        throw createServiceError(
            503,
            "PASSWORD_RESET_DELIVERY_UNAVAILABLE",
            "Password reset delivery is not configured."
        );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find eligible account.
    const user = await User.findOne({
        where: {
            email: normalizedEmail
        },
        attributes: [
            "id",
            "email",
            "passwordHash",
            "accountStatus"
        ]
    });

    // Do not disclose whether an account exists.
    if (
        !user ||
        !user.passwordHash ||
        user.accountStatus !== ACCOUNT_STATUS.ACTIVE
    ) {
        return GENERIC_RESPONSE;
    }

    // Generate a fresh OTP.
    const otp = generateOtp();

    // Hash OTP using HMAC-SHA256.
    const otpHash = hashOtp({
        userId: user.id,
        purpose: OTP_PURPOSE.PASSWORD_RESET,
        otp
    });

    // Store hash with atomic cooldown and hourly limits.
    const result = await issueOtpHash({
        userId: user.id,
        purpose: OTP_PURPOSE.PASSWORD_RESET,
        otpHash,
        ttlSeconds: OTP_TTL_SECONDS,
        cooldownSeconds: OTP_REQUEST_COOLDOWN_SECONDS,
        maxRequests: OTP_MAX_REQUESTS_PER_HOUR,
        hourlyWindowSeconds: OTP_HOURLY_WINDOW_SECONDS
    });

    // Cooldown active or hourly limit reached.
    if (!result.issued) {
        return GENERIC_RESPONSE;
    }

    try {
        // Audit metadata only. Never store OTP itself.
        await AuthAuditLog.create({
            actorUserId: null,
            targetUserId: user.id,
            action: "PASSWORD_RESET_OTP_ISSUED",
            metadata: {
                purpose: OTP_PURPOSE.PASSWORD_RESET,
                requestedFromIp: ipAddress || null,
                expiresInSeconds: OTP_TTL_SECONDS
            }
        });

    } catch (error) {
        // Clean up only if this exact OTP remains current.
        await deleteOtpIfHashMatches({
            userId: user.id,
            purpose: OTP_PURPOSE.PASSWORD_RESET,
            expectedHash: otpHash
        }).catch(() => {});

        throw error;
    }

    // DEVELOPMENT ONLY. Notification Service will replace this.
    console.info(
        "[DEV ONLY] Password reset OTP generated:",
        {
            userId: user.id,
            otp
        }
    );

    return GENERIC_RESPONSE;
};

module.exports = {
    requestPasswordReset
};