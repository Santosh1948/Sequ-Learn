const { sequelize } = require("../config/database");

const {
    User,
    Session,
    RefreshToken,
    AuthAuditLog
} = require("../models");

const ACCOUNT_STATUS = require("../constants/account-status");

const {
    generateSecureToken,
    hashToken
} = require("../utils/token.util");

const {
    SESSION_TTL_MS
} = require("../config/session.config");

const {
    REFRESH_TOKEN_TTL_MS
} = require("../config/refresh-token.config");

const createSession = async ({
    userId,
    ipAddress,
    userAgent,
    expectedPasswordHash
}) => {
    const now = new Date();

    // Absolute session expiration.
    const sessionExpiresAt = new Date(
        now.getTime() + SESSION_TTL_MS
    );

    // Refresh token must not outlive its session.
    const refreshTokenExpiresAt = new Date(
        Math.min(
            now.getTime() + REFRESH_TOKEN_TTL_MS,
            sessionExpiresAt.getTime()
        )
    );

    // Generate raw token. Never store it in MySQL.
    const rawRefreshToken = generateSecureToken(32);

    const tokenHash = hashToken(rawRefreshToken);

    const csrfToken = generateSecureToken(32);
    const csrfTokenHash = hashToken(csrfToken);

    const session = await sequelize.transaction(
        async (transaction) => {
            // Lock and recheck user status to prevent login vs suspension race conditions.
            const user = await User.findByPk(userId, {
                attributes: ["id", "accountStatus", "passwordHash"],
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (
                !user ||
                user.accountStatus !== ACCOUNT_STATUS.ACTIVE
            ) {
                const error = new Error(
                    "Account is not available for login."
                );

                error.statusCode = 403;
                error.code = "ACCOUNT_UNAVAILABLE";

                throw error;
            }

            if (
                expectedPasswordHash &&
                user.passwordHash !== expectedPasswordHash
            ) {
                const error = new Error(
                    "Credentials changed during login. Please login again."
                );

                error.statusCode = 401;
                error.code = "CREDENTIALS_CHANGED";

                throw error;
            }

            // 1. Create session.
            const newSession = await Session.create({
                userId,
                deviceName: null,
                userAgent: userAgent || null,
                ipAddress: ipAddress || null,
                lastUsedAt: now,
                expiresAt: sessionExpiresAt,
                revokedAt: null,
                revocationReason: null,
                csrfTokenHash
            }, {
                transaction
            });

            // 2. Store refresh-token hash.
            await RefreshToken.create({
                sessionId: newSession.id,
                tokenHash,
                expiresAt: refreshTokenExpiresAt,
                usedAt: null,
                revokedAt: null,
                replacedById: null
            }, {
                transaction
            });

            // 3. Record audit log.
            await AuthAuditLog.create({
                actorUserId: userId,
                targetUserId: userId,
                action: "SESSION_CREATED",
                metadata: {
                    sessionId: newSession.id,
                    ipAddress: ipAddress || null,
                    sessionExpiresAt:
                        sessionExpiresAt.toISOString(),
                    refreshTokenExpiresAt:
                        refreshTokenExpiresAt.toISOString()
                }
            }, {
                transaction
            });

            return {
                id: newSession.id,
                expiresAt: newSession.expiresAt,
                lastUsedAt: newSession.lastUsedAt
            };
        }
    );

    // Return raw token only to the calling application layer.
    return {
        session,
        refreshToken: rawRefreshToken,
        csrfToken
    };
};

module.exports = {
    createSession
};