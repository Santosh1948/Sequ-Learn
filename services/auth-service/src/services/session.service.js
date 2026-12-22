const { sequelize } = require("../config/database");

const {
    Session,
    AuthAuditLog
} = require("../models");

const {
    SESSION_TTL_MS
} = require("../config/session.config");

const createSession = async ({
    userId,
    ipAddress,
    userAgent
}) => {
    const now = new Date();

    const expiresAt = new Date(
        now.getTime() + SESSION_TTL_MS
    );

    const session = await sequelize.transaction(
        async (transaction) => {

            const newSession = await Session.create({
                userId,
                deviceName: null,
                userAgent: userAgent || null,
                ipAddress: ipAddress || null,
                lastUsedAt: now,
                expiresAt,
                revokedAt: null,
                revocationReason: null
            }, {
                transaction
            });

            await AuthAuditLog.create({
                actorUserId: userId,
                targetUserId: userId,
                action: "SESSION_CREATED",
                metadata: {
                    sessionId: newSession.id,
                    ipAddress: ipAddress || null,
                    expiresAt: expiresAt.toISOString()
                }
            }, {
                transaction
            });

            return newSession;
        }
    );

    return {
        id: session.id,
        expiresAt: session.expiresAt,
        lastUsedAt: session.lastUsedAt
    };
};

module.exports = {
    createSession
};