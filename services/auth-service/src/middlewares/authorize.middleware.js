const authorizationService = require("../services/authorization.service");

const createAuthorizationError = (
    statusCode,
    code,
    message
) => {
    const error = new Error(message);

    error.statusCode = statusCode;
    error.code = code;

    return error;
};

// Load authorization context once per request.
const getAuthorizationContext = async (req) => {

    if (!req.auth || !req.auth.userId) {
        throw createAuthorizationError(
            401,
            "AUTHENTICATION_REQUIRED",
            "Authentication is required."
        );
    }

    if (!req.authz) {
        req.authz =
            await authorizationService.getPlatformAuthorizationContext(
                req.auth.userId
            );
    }

    return req.authz;
};

// Permission-based authorization.
const authorize = (permissionKey) => {

    if (
        typeof permissionKey !== "string" ||
        !/^[a-z][a-z0-9_.-]{1,127}$/.test(permissionKey)
    ) {
        throw new Error("Invalid permission key");
    }

    return async (req, res, next) => {
        try {
            const authorization =
                await getAuthorizationContext(req);

            const hasPermission =
                authorization.permissionKeys.includes(
                    permissionKey
                );

            if (!hasPermission) {
                throw createAuthorizationError(
                    403,
                    "INSUFFICIENT_PERMISSION",
                    "You do not have permission to perform this action."
                );
            }

            return next();

        } catch (error) {
            return next(error);
        }
    };
};

// Platform role-based authorization.
const requirePlatformRole = (roleCode) => {

    if (
        typeof roleCode !== "string" ||
        !/^[A-Z][A-Z0-9_]*$/.test(roleCode)
    ) {
        throw new Error("Invalid platform role code");
    }

    return async (req, res, next) => {
        try {
            const authorization =
                await getAuthorizationContext(req);

            const hasRole = authorization.roles.some(
                role => role.code === roleCode
            );

            if (!hasRole) {
                throw createAuthorizationError(
                    403,
                    "PLATFORM_ROLE_REQUIRED",
                    "You do not have the required platform role."
                );
            }

            return next();

        } catch (error) {
            return next(error);
        }
    };
};

module.exports = {
    authorize,
    requirePlatformRole
};