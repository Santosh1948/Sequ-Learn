const passwordService = require("../services/password.service");
const passwordResetService = require("../services/password-reset.service");

const {
    REFRESH_COOKIE_NAME,
    clearRefreshCookieOptions
} = require("../config/cookie.config");

const changePassword = async (req, res, next) => {
    try {
        const {
            currentPassword,
            newPassword
        } = req.validated.body;

        const result = await passwordService.changePassword({
            userId: req.auth.userId,
            currentPassword,
            newPassword,
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });

        // Clear the current browser's refresh cookie.
        res.clearCookie(
            REFRESH_COOKIE_NAME,
            clearRefreshCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Password changed successfully. Please login again.",
            data: result
        });

    } catch (error) {
        return next(error);
    }
};

const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.validated.body;

        await passwordResetService.requestPasswordReset({
            email,
            ipAddress: req.ip
        });

        return res.status(202).json({
            success: true,
            message:
                "If an eligible account exists, password reset instructions will be provided."
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    changePassword,
    forgotPassword
};