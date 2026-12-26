const escapeHtml = require("./helpers/escape-html");
const { renderEmailLayout } = require("./layout");

const renderEmailVerificationTemplate = ({
    recipientName,
    otp,
    expiresInMinutes = 10
}) => {
    if (!/^\d{8}$/.test(otp)) {
        throw new Error("Invalid email verification OTP.");
    }

    const safeName = escapeHtml(recipientName || "there");
    const safeOtp = escapeHtml(otp);
    const safeExpiry = escapeHtml(expiresInMinutes);

    const subject = "Verify your PerformX email address";

    const text = `
Hello ${recipientName || "there"},

Please verify your email address using this OTP:

${otp}

This OTP expires in ${expiresInMinutes} minutes.
`;

    const html = renderEmailLayout({
        title: subject,
        previewText: "Verify your PerformX email address",
        body: `
            <h2>Email Verification</h2>

            <p>Hello ${safeName},</p>

            <p>
                Use the following OTP to verify your email address.
            </p>

            <div style="
                padding: 20px;
                margin: 24px 0;
                background: #f4f4f5;
                text-align: center;
                border-radius: 8px;
            ">
                <h1 style="
                    letter-spacing: 8px;
                    color: #2563eb;
                ">
                    ${safeOtp}
                </h1>
            </div>

            <p>
                This OTP expires in
                <strong>${safeExpiry} minutes</strong>.
            </p>
        `
    });

    return {
        notificationType: "EMAIL_VERIFICATION",
        subject,
        text,
        html
    };
};

module.exports = {
    renderEmailVerificationTemplate
};