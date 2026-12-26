const escapeHtml = require("./helpers/escape-html");
const { renderEmailLayout } = require("./layout");

const renderPasswordResetTemplate = ({
    recipientName,
    otp,
    expiresInMinutes = 10
}) => {
    if (!/^\d{8}$/.test(otp)) {
        throw new Error("Invalid password reset OTP.");
    }

    const safeName = escapeHtml(recipientName || "there");
    const safeOtp = escapeHtml(otp);
    const safeExpiry = escapeHtml(expiresInMinutes);

    const subject = "Reset your PerformX password";

    const text = `
Hello ${recipientName || "there"},

We received a request to reset your PerformX password.

Your OTP is: ${otp}

This OTP expires in ${expiresInMinutes} minutes.

If you did not request this, please ignore this email.
`;

    const html = renderEmailLayout({
        title: subject,
        previewText: "Your PerformX password reset code",
        body: `
            <h2>Password Reset</h2>

            <p>Hello ${safeName},</p>

            <p>
                We received a request to reset your PerformX password.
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

            <p>
                If you did not request this password reset,
                please ignore this email.
            </p>
        `
    });

    return {
        notificationType: "PASSWORD_RESET",
        subject,
        text,
        html
    };
};

module.exports = {
    renderPasswordResetTemplate
};