const { Op } = require("sequelize");

const sequelize = require("../config/database");

const {
    User,
    Session,
    RefreshToken,
    Role,
    PlatformRoleAssignment,
    AuthAuditLog
} = require("../models");

const ACCOUNT_STATUS = require("../constants/account-status");

const createServiceError = (statusCode, code, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
};


// 1. List and search users.
const listUsers = async ({
    search,
    accountStatus,
    page,
    limit
}) => {
    const where = {};

    if (accountStatus) {
        where.accountStatus = accountStatus;
    }

    if (search) {
        where[Op.or] = [
            {
                firstName: {
                    [Op.like]: `%${search}%`
                }
            },
            {
                lastName: {
                    [Op.like]: `%${search}%`
                }
            },
            {
                email: {
                    [Op.like]: `%${search}%`
                }
            }
        ];
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await User.findAndCountAll({
        where,
        attributes: [
            "id",
            "firstName",
            "lastName",
            "email",
            "accountStatus",
            "emailVerifiedAt",
            "createdAt",
            "updatedAt"
        ],
        order: [["createdAt", "DESC"]],
        limit,
        offset
    });

    return {
        users: rows,
        pagination: {
            page,
            limit,
            totalRecords: count,
            totalPages: Math.ceil(count / limit)
        }
    };
};


// 2. Get one user.
const getUserById = async (userId) => {
    const user = await User.findByPk(userId, {
        attributes: [
            "id",
            "firstName",
            "lastName",
            "email",
            "accountStatus",
            "emailVerifiedAt",
            "createdAt",
            "updatedAt"
        ]
    });

    if (!user) {
        throw createServiceError(
            404,
            "USER_NOT_FOUND",
            "User account not found."
        );
    }

    return user;
};


// 3. Suspend an active account.
const suspendUser = async ({
    userId,
    actorUserId,
    reason
}) => {
    if (userId === actorUserId) {
        throw createServiceError(
            409,
            "SELF_SUSPENSION_NOT_ALLOWED",
            "You cannot suspend your own account."
        );
    }

    return sequelize.transaction(async (transaction) => {

        // Lock the SUPER_ADMIN role so concurrent admin suspensions
        // cannot independently remove the last active administrator.
        const superAdminRole = await Role.findOne({
            where: {
                code: "SUPER_ADMIN",
                scopeType: "PLATFORM"
            },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        const user = await User.findByPk(userId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!user) {
            throw createServiceError(
                404,
                "USER_NOT_FOUND",
                "User account not found."
            );
        }

        if (user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
            throw createServiceError(
                409,
                "ACCOUNT_NOT_ACTIVE",
                "Only active accounts can be suspended."
            );
        }

        // Protect the last active SUPER_ADMIN.
        if (superAdminRole) {
            const assignment = await PlatformRoleAssignment.findOne({
                where: {
                    userId: user.id,
                    roleId: superAdminRole.id
                },
                transaction
            });

            if (assignment) {
                const assignments =
                    await PlatformRoleAssignment.findAll({
                        where: {
                            roleId: superAdminRole.id
                        },
                        attributes: ["userId"],
                        transaction
                    });

                const superAdminUserIds = [
                    ...new Set(
                        assignments.map(item => item.userId)
                    )
                ];

                const activeSuperAdminCount = superAdminUserIds.length
                    ? await User.count({
                        where: {
                            id: {
                                [Op.in]: superAdminUserIds
                            },
                            accountStatus: ACCOUNT_STATUS.ACTIVE
                        },
                        transaction
                    })
                    : 0;

                if (activeSuperAdminCount <= 1) {
                    throw createServiceError(
                        409,
                        "LAST_ACTIVE_SUPER_ADMIN",
                        "The last active SUPER_ADMIN cannot be suspended."
                    );
                }
            }
        }

        // Find all active sessions belonging to the user.
        const sessions = await Session.findAll({
            where: {
                userId: user.id,
                revokedAt: null
            },
            attributes: ["id"],
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        const sessionIds = sessions.map(session => session.id);

        const now = new Date();

        // 1. Change account status.
        await user.update({
            accountStatus: ACCOUNT_STATUS.SUSPENDED
        }, {
            transaction
        });

        // 2. Revoke every active session.
        let revokedSessionCount = 0;

        if (sessionIds.length > 0) {
            const result = await Session.update({
                revokedAt: now,
                revocationReason: "ACCOUNT_SUSPENDED"
            }, {
                where: {
                    id: {
                        [Op.in]: sessionIds
                    },
                    userId: user.id,
                    revokedAt: null
                },
                transaction
            });

            revokedSessionCount = result[0];
        }

        // 3. Revoke all outstanding refresh tokens.
        const [revokedRefreshTokenCount] =
            sessionIds.length > 0
                ? await RefreshToken.update({
                    revokedAt: now
                }, {
                    where: {
                        sessionId: {
                            [Op.in]: sessionIds
                        },
                        revokedAt: null
                    },
                    transaction
                })
                : [0];

        // 4. Record the administrative action.
        await AuthAuditLog.create({
            actorUserId,
            targetUserId: user.id,
            action: "USER_SUSPENDED",
            metadata: {
                reason,
                revokedSessionCount,
                revokedRefreshTokenCount
            }
        }, {
            transaction
        });

        return {
            userId: user.id,
            accountStatus: user.accountStatus,
            revokedSessionCount,
            revokedRefreshTokenCount
        };
    });
};


// 4. Reactivate a suspended account.
const reactivateUser = async ({
    userId,
    actorUserId,
    reason
}) => {
    if (userId === actorUserId) {
        throw createServiceError(
            409,
            "SELF_REACTIVATION_NOT_ALLOWED",
            "Self-reactivation is not allowed through this operation."
        );
    }

    return sequelize.transaction(async (transaction) => {

        const user = await User.findByPk(userId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!user) {
            throw createServiceError(
                404,
                "USER_NOT_FOUND",
                "User account not found."
            );
        }

        if (user.accountStatus !== ACCOUNT_STATUS.SUSPENDED) {
            throw createServiceError(
                409,
                "ACCOUNT_NOT_SUSPENDED",
                "Only suspended accounts can be reactivated."
            );
        }

        await user.update({
            accountStatus: ACCOUNT_STATUS.ACTIVE
        }, {
            transaction
        });

        // Do not restore previous sessions or refresh tokens.
        await AuthAuditLog.create({
            actorUserId,
            targetUserId: user.id,
            action: "USER_REACTIVATED",
            metadata: {
                reason
            }
        }, {
            transaction
        });

        return {
            userId: user.id,
            accountStatus: user.accountStatus
        };
    });
};


module.exports = {
    listUsers,
    getUserById,
    suspendUser,
    reactivateUser
};