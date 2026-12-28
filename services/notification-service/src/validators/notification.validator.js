const Joi = require("joi");

const otpTemplateDataSchema = Joi.object({
    otp: Joi.string()
        .pattern(/^\d{8}$/)
        .required(),

    expiresInMinutes: Joi.number()
        .integer()
        .min(1)
        .max(60)
        .default(10)
}).unknown(false);

const activationTemplateDataSchema = Joi.object({
    activationUrl: Joi.string()
        .uri({
            scheme: ["http", "https"]
        })
        .required(),

    expiresInHours: Joi.number()
        .integer()
        .min(1)
        .max(72)
        .default(24)
}).unknown(false);

const organizationInvitationTemplateDataSchema = Joi.object({
    organizationName: Joi.string()
        .max(150)
        .required(),

    roleCode: Joi.string()
        .valid(
            "ORG_ADMIN",
            "BRANCH_ADMIN",
            "HR",
            "MANAGER",
            "EMPLOYEE"
        )
        .required(),

    invitationUrl: Joi.string()
        .uri({ scheme: ["http", "https"] })
        .required(),

    expiresAt: Joi.date()
        .iso()
        .required()
}).unknown(false);

const createNotificationSchema = Joi.object({
    idempotencyKey: Joi.string()
        .trim()
        .min(1)
        .max(128)
        .required(),

    sourceService: Joi.string()
        .valid("auth-service", "organization-service")
        .required(),

    notificationType: Joi.string()
        .valid(
            "ACCOUNT_ACTIVATION",
            "PASSWORD_RESET",
            "EMAIL_VERIFICATION",
            "ORGANIZATION_INVITATION"
        )
        .required(),

    recipientEmail: Joi.string()
        .trim()
        .lowercase()
        .email()
        .max(254)
        .required(),

    recipientName: Joi.string()
        .trim()
        .max(100)
        .allow(null, "")
        .optional(),

    templateKey: Joi.string()
        .valid(
            "password-reset",
            "account-activation",
            "email-verification",
            "organization-invitation"
        )
        .required(),

    templateData: Joi.alternatives()
        .conditional("templateKey", {
            switch: [
                {
                    is: "password-reset",
                    then: otpTemplateDataSchema
                },
                {
                    is: "email-verification",
                    then: otpTemplateDataSchema
                },
                {
                    is: "account-activation",
                    then: activationTemplateDataSchema
                },
                {
                    is: "organization-invitation",
                    then: organizationInvitationTemplateDataSchema
                }
            ],
            otherwise: Joi.forbidden()
        })
        .required(),

    metadata: Joi.object()
        .optional()
}).unknown(false);

module.exports = {
    createNotificationSchema
};
