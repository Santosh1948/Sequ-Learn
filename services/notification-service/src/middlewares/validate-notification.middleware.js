const {
    createNotificationSchema
} = require("../validators/notification.validator");

const validateNotification = (req, res, next) => {
    const { error, value } = createNotificationSchema.validate(
        req.body,
        {
            abortEarly: false,
            allowUnknown: false,
            convert: true
        }
    );

    if (error) {
        return res.status(400).json({
            success: false,
            message: "Validation failed.",
            details: error.details.map(item => item.message)
        });
    }

    req.validatedBody = value;

    next();
};

module.exports = validateNotification;