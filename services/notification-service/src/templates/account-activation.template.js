const escapeHtml = require("./helpers/escape-html");
const { renderEmailLayout } = require("./layout");

const renderAccountActivationTemplate = ({
    recipientName,
    activationUrl,
    expiresInHours = 24
}) => {
    let parsedUrl;

    try {
        parsedUrl = new URL(activationUrl);
    } catch {
        throw new Error("Invalid account activation URL.");
    }

    const allowedProtocols =
        process.env.NODE_ENV === "production"
            ? ["https:"]
            : ["http:", "https:"];

    if (
        !allowedProtocols.includes(parsedUrl.protocol) ||
        parsedUrl.username ||
        parsedUrl.password
    ) {
        throw new Error("Unsafe account activation URL.");
    }

    const safeName = escapeHtml(recipientName || "there");
    const safeUrl = escapeHtml(parsedUrl.toString());
    const safeExpiry = escapeHtml(expiresInHours);

    const subject = "Activate your PerformX account";

    const text = `
Hello ${recipientName || "there"},

Welcome to PerformX.

Please activate your account using this link:

${parsedUrl.toString()}

This link expires in ${expiresInHours} hours.
`;

    const html = renderEmailLayout({
        title: subject,
        previewText: "Activate your PerformX account",
        body: `
            <h2>Welcome to PerformX!</h2>

            <p>Hello ${safeName},</p>

            <p>
                You have been invited to activate your PerformX account.
            </p>

            <p style="text-align: center; margin: 32px 0;">
                <a
                    href="${safeUrl}"
                    style="
                        display: inline-block;
                        padding: 14px 24px;
                        background: #2563eb;
                        color: #ffffff;
                        text-decoration: none;
                        border-radius: 6px;
                    "
                >
                    Activate Account
                </a>
            </p>

            <p>
                This link expires in
                <strong>${safeExpiry} hours</strong>.
            </p>
        `
    });

    return {
        notificationType: "ACCOUNT_ACTIVATION",
        subject,
        text,
        html
    };
};

module.exports = {
    renderAccountActivationTemplate
};