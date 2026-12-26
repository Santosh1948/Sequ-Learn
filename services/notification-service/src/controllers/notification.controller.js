const notificationService = require("../services/notification.service");

const createNotification = async (req, res, next) => {
    try {
        const result = await notificationService.createNotification(
            req.validatedBody
        );

        return res.status(202).json({
            success: true,
            message: "Notification accepted for processing.",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createNotification
};