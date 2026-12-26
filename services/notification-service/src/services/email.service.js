const transporter = require("../config/mailer");

const sendEmail = async ({
    to,
    subject,
    text,
    html
}) => {
    if (!to || !subject || (!text && !html)) {
        throw new Error("Invalid email details.");
    }

    const result = await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to,
        subject,
        text,
        html
    });

    return {
        messageId: result.messageId,
        accepted: result.accepted,
        rejected: result.rejected
    };
};

module.exports = {
    sendEmail
};