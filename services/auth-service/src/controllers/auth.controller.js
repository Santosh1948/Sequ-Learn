const authService = require("../services/auth.service");

const login = async (req, res, next) => {
    try {
        const { email, password } = req.validated.body;

        const result = await authService.login({
            email,
            password,
            ipAddress: req.ip,
            userAgent: req.get("user-agent")
        });

        return res.status(200).json({
            success: true,
            message: "Credentials verified successfully.",
            data: result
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

module.exports = {
    login,
    getCurrentUser
};