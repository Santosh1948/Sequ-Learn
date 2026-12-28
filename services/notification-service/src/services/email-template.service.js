const {
    renderPasswordResetTemplate
} = require("../templates/password-reset.template");

const {
    renderAccountActivationTemplate
} = require("../templates/account-activation.template");

const {
    renderEmailVerificationTemplate
} = require("../templates/email-verification.template");

const createOrganizationInvitationTemplate = require(
    "../templates/organization-invitation.template"
);

const templates = {
    "password-reset": {
        notificationType: "PASSWORD_RESET",
        render: renderPasswordResetTemplate
    },

    "account-activation": {
        notificationType: "ACCOUNT_ACTIVATION",
        render: renderAccountActivationTemplate
    },

    "email-verification": {
        notificationType: "EMAIL_VERIFICATION",
        render: renderEmailVerificationTemplate
    },

    "organization-invitation": {
        notificationType: "ORGANIZATION_INVITATION",
        render: createOrganizationInvitationTemplate
    }
};

const renderEmailTemplate = ({
    templateKey,
    recipientName,
    templateData
}) => {
    const template = templates[templateKey];

    if (!template) {
        const error = new Error("Unsupported email template.");
        error.statusCode = 400;
        error.code = "UNSUPPORTED_EMAIL_TEMPLATE";
        throw error;
    }

    return {
        notificationType: template.notificationType,
        ...template.render({
            recipientName,
            ...templateData
        })
    };
};

module.exports = {
    renderEmailTemplate
};