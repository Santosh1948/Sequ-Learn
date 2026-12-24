const bcrypt = require("bcrypt");

const sequelize = require("../config/database");

const {
    User,
    Session,
    RefreshToken,
    AuthAuditLog
} = require("../models");

const ACCOUNT_STATUS = require("../constants/account-status");

const createPasswordError = (statusCode, code, message) => {
    const error = new Error(message);

    error.statusCode = statusCode;
    error.code = code;

    return error;
};

const changePassword = async ({
    userId,
    currentPassword,
    newPassword,
    ipAddress,
    userAgent
}) => {
    // 1. Fetch the current user.
    const existingUser = await User.findByPk(userId, {
        attributes: [
            "id",
            "passwordHash",
            "accountStatus"
        ]
    });

    if (
        !existingUser ||
        existingUser.accountStatus !== ACCOUNT_STATUS.ACTIVE
    ) {
        throw createPasswordError(
            403,
            "ACCOUNT_UNAVAILABLE",
            "Account is not available."
        );
    }

    if (!existingUser.passwordHash) {
        throw createPasswordError(
            409,
            "PASSWORD_NOT_SET",
            "Account password has not been set."
        );
    }

    // 2. Verify current password.
    const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        existingUser.passwordHash
    );

    if (!isCurrentPasswordValid) {
        throw createPasswordError(
            400,
            "CURRENT_PASSWORD_INVALID",
            "Current password is incorrect."
        );
    }

    // 3. Hash new password outside the DB transaction.
    const newPasswordHash = await bcrypt.hash(
        newPassword,
        12
    );

    // 4. Update password and revoke sessions atomically.
    return sequelize.transaction(async (transaction) => {

        // Lock user to prevent concurrent password changes.
        const user = await User.findByPk(userId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (
            !user ||
            user.accountStatus !== ACCOUNT_STATUS.ACTIVE
        ) {
            throw createPasswordError(
                403,
                "ACCOUNT_UNAVAILABLE",
                "Account is not available."
            );
        }

        // Detect another password change that happened
        // after the initial bcrypt comparison.
        if (user.passwordHash !== existingUser.passwordHash) {
            throw createPasswordError(
                409,
                "PASSWORD_CHANGED_CONCURRENTLY",
                "Password changed during this operation. Please login again."
            );
        }

        const now = new Date();

        // 5. Update password.
        await user.update({
            passwordHash: newPasswordHash
        }, {
            transaction
        });

        // 6. Find all sessions belonging to this user.
        const sessions = await Session.findAll({
            where: {
                userId
            },
            attributes: ["id"],
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        const sessionIds = sessions.map(
            session => session.id
        );

        // 7. Revoke all active sessions.
        const [revokedSessionCount] = await Session.update({
            revokedAt: now,
            revocationReason: "PASSWORD_CHANGED"
        }, {
            where: {
                userId,
                revokedAt: null
            },
            transaction
        });

        // 8. Revoke every outstanding refresh token.
        let revokedRefreshTokenCount = 0;

        if (sessionIds.length > 0) {
            const [count] = await RefreshToken.update({
                revokedAt: now
            }, {
                where: {
                    sessionId: sessionIds,
                    revokedAt: null
                },
                transaction
            });

            revokedRefreshTokenCount = count;
        }

        // 9. Record audit log.
        await AuthAuditLog.create({
            actorUserId: userId,
            targetUserId: userId,
            action: "PASSWORD_CHANGED",
            metadata: {
                revokedSessionCount,
                revokedRefreshTokenCount,
                ipAddress: ipAddress || null,
                userAgent: userAgent || null
            }
        }, {
            transaction
        });

        return {
            passwordChangedAt: now,
            revokedSessionCount,
            revokedRefreshTokenCount
        };
    });
};

module.exports = {
    changePassword
};