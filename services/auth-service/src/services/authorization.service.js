const { Op } = require("sequelize");

const {
    PlatformRoleAssignment,
    Role,
    RolePermission,
    Permission
} = require("../models");

const getPlatformAuthorizationContext = async (userId) => {

    // 1. Find the user's platform role assignments.
    const assignments = await PlatformRoleAssignment.findAll({
        where: { userId },
        attributes: ["roleId"]
    });

    const assignedRoleIds = [
        ...new Set(assignments.map(item => item.roleId))
    ];

    if (assignedRoleIds.length === 0) {
        return {
            userId,
            roles: [],
            permissionKeys: []
        };
    }

    // 2. Load only active platform roles.
    const roles = await Role.findAll({
        where: {
            id: {
                [Op.in]: assignedRoleIds
            },
            scopeType: "PLATFORM",
            isActive: true
        },
        attributes: [
            "id",
            "name",
            "code",
            "scopeType"
        ]
    });

    const activeRoleIds = roles.map(role => role.id);

    if (activeRoleIds.length === 0) {
        return {
            userId,
            roles: [],
            permissionKeys: []
        };
    }

    // 3. Find permissions assigned to those roles.
    const rolePermissionRows = await RolePermission.findAll({
        where: {
            roleId: {
                [Op.in]: activeRoleIds
            }
        },
        attributes: [
            "roleId",
            "permissionId"
        ]
    });

    const permissionIds = [
        ...new Set(
            rolePermissionRows.map(item => item.permissionId)
        )
    ];

    if (permissionIds.length === 0) {
        return {
            userId,
            roles: roles.map(role => ({
                id: role.id,
                name: role.name,
                code: role.code,
                scopeType: role.scopeType,
                permissions: []
            })),
            permissionKeys: []
        };
    }

    // 4. Load only active permissions.
    const permissions = await Permission.findAll({
        where: {
            id: {
                [Op.in]: permissionIds
            },
            isActive: true
        },
        attributes: [
            "id",
            "name",
            "permissionKey",
            "module"
        ]
    });

    // 5. Build role-to-permission mapping.
    const permissionMap = new Map();

    for (const item of rolePermissionRows) {
        if (!permissionMap.has(item.roleId)) {
            permissionMap.set(item.roleId, []);
        }

        permissionMap.get(item.roleId).push(item.permissionId);
    }

    const activePermissionMap = new Map(
        permissions.map(permission => [
            permission.id,
            permission.permissionKey
        ])
    );

    // 6. Construct authorization context.
    const resultRoles = roles.map(role => {
        const rolePermissionIds =
            permissionMap.get(role.id) || [];

        const permissionKeys = rolePermissionIds
            .map(id => activePermissionMap.get(id))
            .filter(Boolean);

        return {
            id: role.id,
            name: role.name,
            code: role.code,
            scopeType: role.scopeType,
            permissions: [...new Set(permissionKeys)]
        };
    });

    const allPermissionKeys = [
        ...new Set(
            resultRoles.flatMap(role => role.permissions)
        )
    ];

    return {
        userId,
        roles: resultRoles,
        permissionKeys: allPermissionKeys
    };
};

module.exports = {
    getPlatformAuthorizationContext
};