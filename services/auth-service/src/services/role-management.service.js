const { Op } = require("sequelize");

const sequelize = require("../config/database");

const {
    Role,
    Permission,
    RolePermission,
    AuthAuditLog
} = require("../models");

const createServiceError = (statusCode, code, message) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
};


// 1. List all roles.
const listRoles = async () => {
    const roles = await Role.findAll({
        attributes: [
            "id",
            "name",
            "code",
            "description",
            "scopeType",
            "isSystem",
            "isActive"
        ],
        order: [
            ["scopeType", "ASC"],
            ["code", "ASC"]
        ]
    });

    return roles;
};


// 2. List all permissions.
const listPermissions = async () => {
    const permissions = await Permission.findAll({
        attributes: [
            "id",
            "name",
            "permissionKey",
            "module",
            "description",
            "isActive"
        ],
        order: [
            ["module", "ASC"],
            ["permissionKey", "ASC"]
        ]
    });

    return permissions;
};


// 3. View a role and its permission assignments.
const getRolePermissions = async (roleId) => {
    const role = await Role.findByPk(roleId, {
        attributes: [
            "id",
            "name",
            "code",
            "description",
            "scopeType",
            "isSystem",
            "isActive"
        ]
    });

    if (!role) {
        throw createServiceError(
            404,
            "ROLE_NOT_FOUND",
            "Role not found."
        );
    }

    const mappings = await RolePermission.findAll({
        where: {
            roleId: role.id
        },
        attributes: ["permissionId"]
    });

    const assignedIds = new Set(
        mappings.map(item => item.permissionId)
    );

    const permissions = await Permission.findAll({
        attributes: [
            "id",
            "name",
            "permissionKey",
            "module",
            "description",
            "isActive"
        ],
        order: [
            ["module", "ASC"],
            ["permissionKey", "ASC"]
        ]
    });

    return {
        role,
        permissions: permissions.map(permission => ({
            ...permission.toJSON(),
            assigned: assignedIds.has(permission.id)
        }))
    };
};


// 4. Replace a role's permission mappings.
const updateRolePermissions = async ({
    roleId,
    permissionKeys,
    actorUserId
}) => {
    return sequelize.transaction(async (transaction) => {

        // Lock role to prevent simultaneous permission updates.
        const role = await Role.findByPk(roleId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!role) {
            throw createServiceError(
                404,
                "ROLE_NOT_FOUND",
                "Role not found."
            );
        }

        if (!role.isActive) {
            throw createServiceError(
                409,
                "ROLE_INACTIVE",
                "Cannot update permissions of an inactive role."
            );
        }

        // Prevent accidental SUPER_ADMIN policy lockout.
        if (
            role.code === "SUPER_ADMIN" &&
            !permissionKeys.includes("roles.permissions.update")
        ) {
            throw createServiceError(
                409,
                "SUPER_ADMIN_PERMISSION_REQUIRED",
                "SUPER_ADMIN must retain roles.permissions.update."
            );
        }

        // Find all requested active permissions.
        const requestedPermissions = permissionKeys.length
            ? await Permission.findAll({
                where: {
                    permissionKey: {
                        [Op.in]: permissionKeys
                    },
                    isActive: true
                },
                attributes: [
                    "id",
                    "permissionKey"
                ],
                transaction,
                lock: transaction.LOCK.UPDATE
            })
            : [];

        // Reject unknown or inactive permissions.
        if (requestedPermissions.length !== permissionKeys.length) {
            throw createServiceError(
                400,
                "INVALID_PERMISSION_KEYS",
                "One or more permission keys are invalid or inactive."
            );
        }

        // Load existing mappings with a lock.
        const currentMappings = await RolePermission.findAll({
            where: {
                roleId: role.id
            },
            attributes: ["permissionId"],
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        const currentIds = new Set(
            currentMappings.map(item => item.permissionId)
        );

        const requestedIds = new Set(
            requestedPermissions.map(item => item.id)
        );

        const addedPermissions = requestedPermissions.filter(
            item => !currentIds.has(item.id)
        );

        const removedIds = [...currentIds].filter(
            id => !requestedIds.has(id)
        );

        // Obtain removed permission keys for audit logging.
        const removedPermissions = removedIds.length
            ? await Permission.findAll({
                where: {
                    id: {
                        [Op.in]: removedIds
                    }
                },
                attributes: ["permissionKey"],
                transaction
            })
            : [];

        // Remove mappings that are no longer requested.
        if (removedIds.length > 0) {
            await RolePermission.destroy({
                where: {
                    roleId: role.id,
                    permissionId: {
                        [Op.in]: removedIds
                    }
                },
                transaction
            });
        }

        // Add newly requested mappings.
        if (addedPermissions.length > 0) {
            await RolePermission.bulkCreate(
                addedPermissions.map(permission => ({
                    roleId: role.id,
                    permissionId: permission.id
                })),
                {
                    transaction
                }
            );
        }

        const addedKeys = addedPermissions.map(
            item => item.permissionKey
        );

        const removedKeys = removedPermissions.map(
            item => item.permissionKey
        );

        // Record actual changes in immutable audit history.
        if (addedKeys.length > 0 || removedKeys.length > 0) {
            await AuthAuditLog.create({
                actorUserId,
                targetUserId: null,
                action: "ROLE_PERMISSIONS_UPDATED",
                metadata: {
                    roleId: role.id,
                    roleCode: role.code,
                    scopeType: role.scopeType,
                    addedPermissionKeys: addedKeys,
                    removedPermissionKeys: removedKeys
                }
            }, {
                transaction
            });
        }

        return {
            roleId: role.id,
            roleCode: role.code,
            addedPermissions: addedKeys,
            removedPermissions: removedKeys,
            permissionKeys
        };
    });
};

module.exports = {
    listRoles,
    listPermissions,
    getRolePermissions,
    updateRolePermissions
};