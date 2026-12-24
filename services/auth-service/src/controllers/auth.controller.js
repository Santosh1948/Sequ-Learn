const authService = require("../services/auth.service");

const refreshTokenService = require("../services/refresh-token.service");

const logoutService = require("../services/logout.service");

const {
    REFRESH_COOKIE_NAME,
    refreshCookieOptions,
    clearRefreshCookieOptions
} = require("../config/cookie.config");

const login = async (req, res, next) => {
    try {
        const { email, password } = req.validated.body;

        const result = await authService.login({
            email,
            password,
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });

        const {
            refreshToken,
            ...responseData
        } = result;

        res.cookie(
            REFRESH_COOKIE_NAME,
            refreshToken,
            refreshCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            data: responseData
        });
    } catch (error) {
        next(error);
    }
};

const getCurrentUser = async (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Authentication successful.",
        data: {
            userId: req.auth.userId,
            email: req.auth.email
        }
    });
};

const refreshAccessToken = async (req, res, next) => {
    try {
        const rawRefreshToken =
            req.cookies?.[REFRESH_COOKIE_NAME];

        if (!rawRefreshToken) {
            const error = new Error("Refresh token is required.");
            error.statusCode = 401;
            error.code = "REFRESH_TOKEN_REQUIRED";

            res.clearCookie(
                REFRESH_COOKIE_NAME,
                clearRefreshCookieOptions
            );

            return next(error);
        }

        const result = await refreshTokenService.rotateRefreshToken({
            rawRefreshToken
        });

        // Set replacement refresh token.
        const remainingTtl = Math.max(
            0,
            new Date(result.refreshTokenExpiresAt).getTime() -
            Date.now()
        );

        res.cookie(
            REFRESH_COOKIE_NAME,
            result.refreshToken,
            {
                ...refreshCookieOptions,
                maxAge: remainingTtl
            }
        );

        // Never return the refresh token in JSON.
        return res.status(200).json({
            success: true,
            message: "Access token refreshed successfully.",
            data: {
                accessToken: result.accessToken,
                tokenType: "Bearer",
                expiresIn: 900,
                sessionId: result.sessionId
            }
        });

    } catch (error) {
        // Clear invalid, expired or replayed refresh cookies.
        if (
            error.statusCode === 401 ||
            error.statusCode === 403
        ) {
            res.clearCookie(
                REFRESH_COOKIE_NAME,
                clearRefreshCookieOptions
            );
        }

        return next(error);
    }
};

const logout = async (req, res, next) => {
    try {
        await logoutService.logoutCurrentSession({
            userId: req.auth.userId,
            sessionId: req.auth.sessionId,
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });

        // Clear refresh token from the current browser.
        res.clearCookie(
            REFRESH_COOKIE_NAME,
            clearRefreshCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Logged out successfully."
        });

    } catch (error) {
        next(error);
    }
};

const logoutAll = async (req, res, next) => {
    try {
        const result = await logoutService.logoutAllSessions({
            userId: req.auth.userId,
            currentSessionId: req.auth.sessionId,
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });

        // Only this browser's cookie can be cleared by this response.
        res.clearCookie(
            REFRESH_COOKIE_NAME,
            clearRefreshCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Successfully logged out from all devices.",
            data: {
                revokedSessionCount: result.revokedSessionCount,
                revokedRefreshTokenCount: result.revokedRefreshTokenCount
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    login,
    getCurrentUser,
    refreshAccessToken,
    logout,
    logoutAll
};