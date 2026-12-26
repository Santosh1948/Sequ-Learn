const transporter = require("../src/config/mailer");

const {
    sendEmail
} = require("../src/services/email.service");

const testEmail = async () => {
    try {
        const recipient = process.env.SMTP_TEST_TO;

        if (!recipient) {
            throw new Error("SMTP_TEST_TO is not configured.");
        }

        const result = await sendEmail({
            to: recipient,
            subject: "PerformX SMTP Test",
            text: "Your PerformX Notification Service SMTP configuration is working.",
            html: `
                <h2>PerformX SMTP Test</h2>
                <p>Your Notification Service can send emails successfully.</p>
            `
        });

        if (result.rejected.length > 0) {
            throw new Error("SMTP rejected the test recipient.");
        }

        console.log("Test email accepted by SMTP server.");
        console.log("Message ID:", result.messageId);

    } catch (error) {
        console.error("Test email failed:", error.message);
        process.exitCode = 1;

    } finally {
        transporter.close();
    }
};

testEmail();