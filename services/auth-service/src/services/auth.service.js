const bcrypt = require("bcrypt");

const { generateAccessToken } = require("../utils/jwt.util");

const {
    User,
    AuthAuditLog
} = require("../models");

const { createSession } = require("./session.service");

const ACCOUNT_STATUS = require("../constants/account-status");

const createAuthError = (statusCode, code, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
};

const recordAuthAudit = async ({
    actorUserId = null,
    targetUserId = null,
    action,
    metadata = {}
}) => {
    await AuthAuditLog.create({
        actorUserId,
        targetUserId,
        action,
        metadata
    });
};

const login = async ({
    email,
    password,
    ipAddress,
    userAgent
}) => {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
        where: {
            email: normalizedEmail
        },
        attributes: [
            "id",
            "firstName",
            "lastName",
            "email",
            "passwordHash",
            "accountStatus"
        ]
    });

    // Same response for unknown email and incorrect password.
    if (!user || !user.passwordHash) {
        await recordAuthAudit({
            action: "LOGIN_FAILED",
            metadata: {
                reason: "INVALID_CREDENTIALS",
                ipAddress,
                userAgent
            }
        });

        throw createAuthError(
            401,
            "INVALID_CREDENTIALS",
            "Invalid email or password."
        );
    }

    // Compare the plain password with the stored bcrypt hash.
    const isPasswordValid = await bcrypt.compare(
        password,
        user.passwordHash
    );

    if (!isPasswordValid) {
        await recordAuthAudit({
            targetUserId: user.id,
            action: "LOGIN_FAILED",
            metadata: {
                reason: "INVALID_CREDENTIALS",
                ipAddress,
                userAgent
            }
        });

        throw createAuthError(
            401,
            "INVALID_CREDENTIALS",
            "Invalid email or password."
        );
    }

    // Credentials are correct, but the account might be blocked.
    if (user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
        await recordAuthAudit({
            actorUserId: null,
            targetUserId: user.id,
            action: "LOGIN_BLOCKED",
            metadata: {
                reason: user.accountStatus,
                ipAddress,
                userAgent
            }
        });

        throw createAuthError(
            403,
            "ACCOUNT_UNAVAILABLE",
            "Your account is not available for login. Contact an administrator."
        );
    }

    const {
        session,
        refreshToken,
        csrfToken
    } = await createSession({
        userId: user.id,
        ipAddress,
        userAgent,
        expectedPasswordHash: user.passwordHash
    });

    const accessToken = generateAccessToken(
        user,
        session.id
    );

    return {
        user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            accountStatus: user.accountStatus
        },
        session: {
            id: session.id,
            expiresAt: session.expiresAt
        },
        accessToken,
        refreshToken,
        csrfToken,
        
        tokenType: "Bearer",
        expiresIn: 900
    };
};

module.exports = {
    login
};