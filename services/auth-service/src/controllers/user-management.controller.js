const accountService = require("../services/account-management.service");

const listUsers = async (req, res, next) => {
    try {
        const result = await accountService.listUsers(
            req.validated.query
        );

        return res.status(200).json({
            success: true,
            message: "Users retrieved successfully.",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const getUser = async (req, res, next) => {
    try {
        const { userId } = req.validated.params;

        const user = await accountService.getUserById(userId);

        return res.status(200).json({
            success: true,
            message: "User retrieved successfully.",
            data: {
                user
            }
        });
    } catch (error) {
        next(error);
    }
};

const suspendUser = async (req, res, next) => {
    try {
        const { userId } = req.validated.params;
        const { reason } = req.validated.body;

        const result = await accountService.suspendUser({
            userId,
            actorUserId: req.auth.userId,
            reason
        });

        return res.status(200).json({
            success: true,
            message: "User account suspended successfully.",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const reactivateUser = async (req, res, next) => {
    try {
        const { userId } = req.validated.params;
        const { reason } = req.validated.body;

        const result = await accountService.reactivateUser({
            userId,
            actorUserId: req.auth.userId,
            reason
        });

        return res.status(200).json({
            success: true,
            message: "User account reactivated successfully.",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    listUsers,
    getUser,
    suspendUser,
    reactivateUser
};