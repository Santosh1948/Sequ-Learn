const transporter = require("../src/config/mailer");

const testSmtp = async () => {
    try {
        await transporter.verify();

        console.log(
            "SMTP connection and authentication successful."
        );

    } catch (error) {
        console.error("SMTP verification failed.");

        console.error({
            code: error.code,
            responseCode: error.responseCode,
            message: error.message
        });

        process.exitCode = 1;

    } finally {
        transporter.close();
    }
};

testSmtp();