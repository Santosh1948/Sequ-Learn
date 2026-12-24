const { sequelize } = require("../config/database");

const {
    User,
    Session,
    RefreshToken,
    AuthAuditLog
} = require("../models");

const {
    generateSecureToken,
    hashToken
} = require("../utils/token.util");

const {
    REFRESH_TOKEN_TTL_MS
} = require("../config/refresh-token.config");

const {
    generateAccessToken
} = require("../utils/jwt.util");

const createAuthError = (statusCode, code, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
};

// Revoke a session and all its refresh tokens.
const revokeSession = async ({
    session,
    reason,
    action,
    tokenId,
    transaction,
    now
}) => {
    await session.update({
        revokedAt: now,
        revocationReason: reason
    }, {
        transaction
    });

    await RefreshToken.update({
        revokedAt: now
    }, {
        where: {
            sessionId: session.id,
            revokedAt: null
        },
        transaction
    });

    await AuthAuditLog.create({
        actorUserId: session.userId,
        targetUserId: session.userId,
        action,
        metadata: {
            sessionId: session.id,
            refreshTokenId: tokenId || null,
            reason
        }
    }, {
        transaction
    });
};

const rotateRefreshToken = async ({
    rawRefreshToken
}) => {
    if (
        typeof rawRefreshToken !== "string" ||
        !/^[a-f0-9]{64}$/i.test(rawRefreshToken)
    ) {
        throw createAuthError(
            401,
            "INVALID_REFRESH_TOKEN",
            "Refresh token is invalid."
        );
    }

    const tokenHash = hashToken(rawRefreshToken);
    const now = new Date();

    const result = await sequelize.transaction(
        async (transaction) => {

            // 1. Find and lock the refresh-token row.
            const storedToken = await RefreshToken.findOne({
                where: {
                    tokenHash
                },
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!storedToken) {
                return {
                    failure: {
                        statusCode: 401,
                        code: "INVALID_REFRESH_TOKEN",
                        message: "Refresh token is invalid."
                    }
                };
            }

            // 2. Find and lock the corresponding session.
            const session = await Session.findByPk(
                storedToken.sessionId,
                {
                    transaction,
                    lock: transaction.LOCK.UPDATE
                }
            );

            if (!session) {
                return {
                    failure: {
                        statusCode: 401,
                        code: "SESSION_NOT_ACTIVE",
                        message: "Session is not active."
                    }
                };
            }

            // 3. Detect previously consumed token reuse.
            if (
                storedToken.usedAt ||
                storedToken.replacedById
            ) {
                const sessionActive =
                    !session.revokedAt &&
                    new Date(session.expiresAt) > now;

                if (sessionActive) {
                    await revokeSession({
                        session,
                        reason: "REFRESH_TOKEN_REUSE_DETECTED",
                        action: "REFRESH_TOKEN_REUSE_DETECTED",
                        tokenId: storedToken.id,
                        transaction,
                        now
                    });
                }

                return {
                    failure: {
                        statusCode: 401,
                        code: "REFRESH_TOKEN_REUSE_DETECTED",
                        message: "Refresh token reuse detected. Please login again."
                    }
                };
            }

            // 4. Reject revoked tokens.
            if (storedToken.revokedAt) {
                return {
                    failure: {
                        statusCode: 401,
                        code: "REFRESH_TOKEN_REVOKED",
                        message: "Refresh token is revoked. Please login again."
                    }
                };
            }

            // 5. Reject expired refresh tokens.
            if (new Date(storedToken.expiresAt) <= now) {
                if (!session.revokedAt) {
                    await revokeSession({
                        session,
                        reason: "REFRESH_TOKEN_EXPIRED",
                        action: "REFRESH_TOKEN_EXPIRED",
                        tokenId: storedToken.id,
                        transaction,
                        now
                    });
                }

                return {
                    failure: {
                        statusCode: 401,
                        code: "REFRESH_TOKEN_EXPIRED",
                        message: "Refresh token expired. Please login again."
                    }
                };
            }

            // 6. Validate session.
            if (
                session.revokedAt ||
                new Date(session.expiresAt) <= now
            ) {
                if (!session.revokedAt) {
                    await revokeSession({
                        session,
                        reason: "SESSION_EXPIRED",
                        action: "SESSION_EXPIRED",
                        tokenId: storedToken.id,
                        transaction,
                        now
                    });
                }

                return {
                    failure: {
                        statusCode: 401,
                        code: "SESSION_NOT_ACTIVE",
                        message: "Session expired or revoked."
                    }
                };
            }

            // 7. Validate the user's current account status.
            const user = await User.findByPk(session.userId, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!user || user.accountStatus !== "ACTIVE") {
                await revokeSession({
                    session,
                    reason: "ACCOUNT_NOT_ACTIVE",
                    action: "REFRESH_BLOCKED_ACCOUNT_INACTIVE",
                    tokenId: storedToken.id,
                    transaction,
                    now
                });

                return {
                    failure: {
                        statusCode: 403,
                        code: "ACCOUNT_UNAVAILABLE",
                        message: "Account is not available. Please contact an administrator."
                    }
                };
            }

            // 8. Generate a replacement refresh token.
            const newRawToken = generateSecureToken(32);
            const newTokenHash = hashToken(newRawToken);

            // Never allow the refresh token to outlive its session.
            const newTokenExpiresAt = new Date(
                Math.min(
                    now.getTime() + REFRESH_TOKEN_TTL_MS,
                    new Date(session.expiresAt).getTime()
                )
            );

            // 9. Insert the replacement token first.
            const newToken = await RefreshToken.create({
                sessionId: session.id,
                tokenHash: newTokenHash,
                expiresAt: newTokenExpiresAt,
                usedAt: null,
                revokedAt: null,
                replacedById: null
            }, {
                transaction
            });

            // 10. Mark the old token as consumed and link its replacement.
            await storedToken.update({
                usedAt: now,
                replacedById: newToken.id
            }, {
                transaction
            });

            // 11. Update session activity.
            await session.update({
                lastUsedAt: now
            }, {
                transaction
            });

            // 12. Record rotation in audit logs.
            await AuthAuditLog.create({
                actorUserId: user.id,
                targetUserId: user.id,
                action: "REFRESH_TOKEN_ROTATED",
                metadata: {
                    sessionId: session.id,
                    previousTokenId: storedToken.id,
                    newTokenId: newToken.id
                }
            }, {
                transaction
            });

            // 13. Generate a new access token.
            const accessToken = generateAccessToken(
                user,
                session.id
            );

            return {
                accessToken,
                refreshToken: newRawToken,
                refreshTokenExpiresAt: newTokenExpiresAt,
                sessionId: session.id
            };
        }
    );

    // Throw AFTER the transaction commits so revocations are not rolled back.
    if (result.failure) {
        throw createAuthError(
            result.failure.statusCode,
            result.failure.code,
            result.failure.message
        );
    }

    return result;
};

module.exports = {
    rotateRefreshToken
};