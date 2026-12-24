const roleService = require("../services/role-management.service");

const listRoles = async (req, res, next) => {
    try {
        const roles = await roleService.listRoles();

        return res.status(200).json({
            success: true,
            message: "Roles retrieved successfully.",
            data: {
                roles
            }
        });
    } catch (error) {
        next(error);
    }
};

const listPermissions = async (req, res, next) => {
    try {
        const permissions = await roleService.listPermissions();

        return res.status(200).json({
            success: true,
            message: "Permissions retrieved successfully.",
            data: {
                permissions
            }
        });
    } catch (error) {
        next(error);
    }
};

const getRolePermissions = async (req, res, next) => {
    try {
        const { roleId } = req.validated.params;

        const result = await roleService.getRolePermissions(roleId);

        return res.status(200).json({
            success: true,
            message: "Role permissions retrieved successfully.",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const updateRolePermissions = async (req, res, next) => {
    try {
        const { roleId } = req.validated.params;
        const { permissionKeys } = req.validated.body;

        const result = await roleService.updateRolePermissions({
            roleId,
            permissionKeys,
            actorUserId: req.auth.userId
        });

        return res.status(200).json({
            success: true,
            message: "Role permissions updated successfully.",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    listRoles,
    listPermissions,
    getRolePermissions,
    updateRolePermissions
};