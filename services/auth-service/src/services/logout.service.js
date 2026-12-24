const { sequelize } = require("../config/database");

const { Op } = require("sequelize");

const {
    Session,
    RefreshToken,
    AuthAuditLog
} = require("../models");

// Logout only the current device/session.
const logoutCurrentSession = async ({
    userId,
    sessionId,
    ipAddress,
    userAgent
}) => {
    return sequelize.transaction(async (transaction) => {

        const session = await Session.findOne({
            where: {
                id: sessionId,
                userId
            },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!session || session.revokedAt) {
            return {
                revoked: false
            };
        }

        const now = new Date();

        // 1. Revoke current session.
        await session.update({
            revokedAt: now,
            revocationReason: "USER_LOGOUT"
        }, {
            transaction
        });

        // 2. Revoke all refresh tokens associated with this session.
        const [revokedTokenCount] = await RefreshToken.update({
            revokedAt: now
        }, {
            where: {
                sessionId: session.id,
                revokedAt: null
            },
            transaction
        });

        // 3. Record audit event.
        await AuthAuditLog.create({
            actorUserId: userId,
            targetUserId: userId,
            action: "USER_LOGOUT",
            metadata: {
                sessionId: session.id,
                revokedRefreshTokenCount: revokedTokenCount,
                ipAddress: ipAddress || null,
                userAgent: userAgent || null
            }
        }, {
            transaction
        });

        return {
            revoked: true,
            revokedRefreshTokenCount: revokedTokenCount
        };
    });
};


// Logout every device/session belonging to this user.
const logoutAllSessions = async ({
    userId,
    currentSessionId,
    ipAddress,
    userAgent
}) => {
    return sequelize.transaction(async (transaction) => {

        const now = new Date();

        // 1. Find and lock all non-revoked sessions.
        const sessions = await Session.findAll({
            where: {
                userId,
                revokedAt: null
            },
            attributes: ["id"],
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        const sessionIds = sessions.map(
            (session) => session.id
        );

        let revokedTokenCount = 0;

        if (sessionIds.length > 0) {

            // 2. Revoke all sessions.
            await Session.update({
                revokedAt: now,
                revocationReason: "USER_LOGOUT_ALL"
            }, {
                where: {
                    id: {
                        [Op.in]: sessionIds
                    },
                    userId,
                    revokedAt: null
                },
                transaction
            });

            // 3. Revoke all associated refresh tokens.
            const [count] = await RefreshToken.update({
                revokedAt: now
            }, {
                where: {
                    sessionId: {
                        [Op.in]: sessionIds
                    },
                    revokedAt: null
                },
                transaction
            });

            revokedTokenCount = count;
        }

        // 4. Record one audit entry for the operation.
        await AuthAuditLog.create({
            actorUserId: userId,
            targetUserId: userId,
            action: "USER_LOGOUT_ALL",
            metadata: {
                currentSessionId,
                revokedSessionCount: sessionIds.length,
                revokedRefreshTokenCount: revokedTokenCount,
                ipAddress: ipAddress || null,
                userAgent: userAgent || null
            }
        }, {
            transaction
        });

        return {
            revokedSessionCount: sessionIds.length,
            revokedRefreshTokenCount: revokedTokenCount
        };
    });
};

module.exports = {
    logoutCurrentSession,
    logoutAllSessions
};