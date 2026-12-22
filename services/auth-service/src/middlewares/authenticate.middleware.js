const { Op } = require("sequelize");

const { verifyAccessToken } = require("../utils/jwt.util");
const { Session } = require("../models");

const createAuthError = (statusCode, code, message) => {
    const error = new Error(message);

    error.statusCode = statusCode;
    error.code = code;

    return error;
};

const authenticate = async (req, res, next) => {
    try {
        const authorizationHeader = req.headers.authorization;

        if (!authorizationHeader) {
            throw createAuthError(
                401,
                "ACCESS_TOKEN_REQUIRED",
                "Access token is required."
            );
        }

        const parts = authorizationHeader.trim().split(/\s+/);

        if (
            parts.length !== 2 ||
            parts[0].toLowerCase() !== "bearer"
        ) {
            throw createAuthError(
                401,
                "INVALID_AUTHORIZATION_HEADER",
                "Bearer token format is required."
            );
        }

        const accessToken = parts[1];

        // Verify JWT.
        const decoded = verifyAccessToken(accessToken);

        if (
            !decoded ||
            typeof decoded.sub !== "string" ||
            typeof decoded.email !== "string" ||
            typeof decoded.sid !== "string"
        ) {
            throw createAuthError(
                401,
                "INVALID_ACCESS_TOKEN",
                "Invalid access token payload."
            );
        }

        // Verify that its database session is active.
        const session = await Session.findOne({
            where: {
                id: decoded.sid,
                userId: decoded.sub,
                revokedAt: null,
                expiresAt: {
                    [Op.gt]: new Date()
                }
            }
        });

        if (!session) {
            throw createAuthError(
                401,
                "SESSION_NOT_ACTIVE",
                "Session is expired or revoked. Please login again."
            );
        }

        // Track the most recent authenticated activity.
        await session.update({
            lastUsedAt: new Date()
        });

        req.auth = {
            userId: decoded.sub,
            email: decoded.email,
            sessionId: session.id,
            issuedAt: decoded.iat,
            expiresAt: decoded.exp
        };

        return next();

    } catch (error) {
        if (error.statusCode) {
            return next(error);
        }

        if (error.name === "TokenExpiredError") {
            return next(
                createAuthError(
                    401,
                    "ACCESS_TOKEN_EXPIRED",
                    "Access token has expired."
                )
            );
        }

        if (error.name === "NotBeforeError") {
            return next(
                createAuthError(
                    401,
                    "ACCESS_TOKEN_NOT_ACTIVE",
                    "Access token is not active yet."
                )
            );
        }

        if (error.name === "JsonWebTokenError") {
            return next(
                createAuthError(
                    401,
                    "INVALID_ACCESS_TOKEN",
                    "Access token is invalid."
                )
            );
        }

        return next(error);
    }
};

module.exports = {
    authenticate
};