const { sequelize } = require("../config/database");

const { Notification } = require("../models");

const {
    connectRabbitMQ,
    getConsumerChannel,
    EMAIL_QUEUE,
    closeRabbitMQ
} = require("../config/rabbitmq");

const {
    decryptPayload
} = require("../utils/payload-encryption.util");

const {
    sendEmail
} = require("../services/email.service");

const delay = (milliseconds) =>
    new Promise(resolve => setTimeout(resolve, milliseconds));

let isShuttingDown = false;


// Process one notification.
const processNotification = async (notificationId) => {
    const notification = await Notification.findByPk(
        notificationId
    );

    if (!notification) {
        console.warn("Notification record not found:", notificationId);
        return;
    }

    // Do not send an already completed notification again.
    if (
        notification.status === "SENT" ||
        notification.status === "FAILED"
    ) {
        return;
    }

    const payload = decryptPayload({
        ciphertext: notification.payloadCiphertext,
        iv: notification.payloadIv,
        authTag: notification.payloadAuthTag
    });

    const maxAttempts = notification.maxAttempts;

    // Resume from the next attempt after an interrupted delivery.
    for (
        let attempt = notification.attemptCount + 1;
        attempt <= maxAttempts;
        attempt++
    ) {
        await notification.update({
            status: "PROCESSING",
            attemptCount: attempt,
            nextRetryAt: null,
            failedAt: null
        });

        try {
            const result = await sendEmail({
                to: notification.recipientEmail,
                subject: notification.subject,
                text: payload.text,
                html: payload.html
            });

            if (
                !result.accepted.includes(
                    notification.recipientEmail
                )
            ) {
                throw new Error("SMTP_RECIPIENT_REJECTED");
            }

            await notification.update({
                status: "SENT",
                providerMessageId: result.messageId,
                sentAt: new Date(),
                lastError: null,
                nextRetryAt: null
            });

            console.log("Notification sent:", notification.id);

            return;
        } catch (error) {
            // Save a safe error code, not credentials or message contents.
            const safeErrorCode =
                String(error.code || error.message || "EMAIL_DELIVERY_FAILED")
                    .replace(/[^a-zA-Z0-9_.-]/g, "_")
                    .slice(0, 100);

            if (attempt === maxAttempts) {
                await notification.update({
                    status: "FAILED",
                    failedAt: new Date(),
                    nextRetryAt: null,
                    lastError: safeErrorCode
                });

                console.error(
                    "Notification delivery permanently failed:",
                    notification.id
                );

                return;
            }

            // Simple exponential retry: 1s, 2s, 4s, 8s.
            const retryDelay = 1000 * (2 ** (attempt - 1));

            await notification.update({
                status: "PROCESSING",
                lastError: safeErrorCode,
                nextRetryAt: new Date(Date.now() + retryDelay)
            });

            console.warn(
                `Email attempt ${attempt} failed. Retrying notification ${notification.id}.`
            );

            await delay(retryDelay);
        }
    }

    // Covers a record which already reached the maximum attempts
    // before a worker restart.
    await notification.update({
        status: "FAILED",
        failedAt: new Date(),
        nextRetryAt: null
    });
};


// Start background worker.
const startEmailWorker = async () => {
    await sequelize.authenticate();

    console.log("Worker database connection ready.");

    await connectRabbitMQ();

    const channel = getConsumerChannel();

    // One message at a time for the initial simple worker.
    await channel.prefetch(1);

    await channel.consume(
        EMAIL_QUEUE,
        async (message) => {
            if (!message) return;

            try {
                const job = JSON.parse(
                    message.content.toString()
                );

                if (
                    typeof job.notificationId !== "string" ||
                    !job.notificationId
                ) {
                    throw new Error("INVALID_NOTIFICATION_JOB");
                }

                await processNotification(job.notificationId);

                // Acknowledge after SENT or final FAILED status.
                channel.ack(message);

            } catch (error) {
                console.error(
                    "Email worker processing error:",
                    error.message
                );

                // Malformed or unprocessable job goes to DLQ.
                channel.nack(message, false, false);
            }
        },
        {
            noAck: false
        }
    );

    console.log("Email worker started:", EMAIL_QUEUE);
};


// Graceful shutdown.
const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log(`${signal} received. Stopping email worker...`);

    try {
        await closeRabbitMQ();
        await sequelize.close();

        console.log("Email worker shutdown complete.");

        process.exit(0);
    } catch (error) {
        console.error("Email worker shutdown failed:", error.message);
        process.exit(1);
    }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

startEmailWorker().catch(async (error) => {
    console.error("Email worker startup failed:", error.message);

    await closeRabbitMQ().catch(() => {});
    await sequelize.close().catch(() => {});

    process.exit(1);
});
