const { Notification } = require("../models");

const {
    encryptPayload
} = require("../utils/payload-encryption.util");

const {
    publishEmailJob
} = require("./notification-publisher.service");

const {
    renderEmailTemplate
} = require("./email-template.service");

const createNotification = async (data) => {
    let notification = await Notification.findOne({
        where: {
            idempotencyKey: data.idempotencyKey
        }
    });

    // Create a new record if the idempotency key is new.
    if (!notification) {
        const email = renderEmailTemplate({
            templateKey: data.templateKey,
            recipientName: data.recipientName,
            templateData: data.templateData
        });

        if (email.notificationType !== data.notificationType) {
            const error = new Error(
                "Notification type does not match email template."
            );

            error.statusCode = 400;
            error.code = "NOTIFICATION_TEMPLATE_MISMATCH";

            throw error;
        }

        const encryptedPayload = encryptPayload({
            text: email.text,
            html: email.html
        });

        try {
            notification = await Notification.create({
                idempotencyKey: data.idempotencyKey,
                sourceService: data.sourceService,
                notificationType: data.notificationType,
                recipientEmail: data.recipientEmail,
                recipientName: data.recipientName || null,
                templateKey: data.templateKey,
                subject: email.subject,

                payloadCiphertext: encryptedPayload.ciphertext,
                payloadIv: encryptedPayload.iv,
                payloadAuthTag: encryptedPayload.authTag,

                metadata: data.metadata || null,
                status: "PENDING",
                attemptCount: 0,
                maxAttempts: 5
            });

        } catch (error) {
            // Another request might have inserted the same key.
            if (error.name !== "SequelizeUniqueConstraintError") {
                throw error;
            }

            notification = await Notification.findOne({
                where: {
                    idempotencyKey: data.idempotencyKey
                }
            });

            if (!notification) {
                throw error;
            }
        }
    }

    // Do not send the same completed or currently processing job again.
    if (notification.status !== "PENDING") {
        return {
            notificationId: notification.id,
            status: notification.status,
            duplicate: true
        };
    }

    // Publish the database record ID, not the sensitive email payload.
    try {
        await publishEmailJob({
            notificationId: notification.id
        });

    } catch (error) {
        // Keep the notification PENDING.
        // A caller retrying with the same idempotency key can republish it.
        await notification.update({
            lastError: "RABBITMQ_PUBLISH_FAILED"
        });

        const publishError = new Error(
            "Notification could not be queued. Please retry."
        );

        publishError.statusCode = 503;
        publishError.code = "NOTIFICATION_QUEUE_UNAVAILABLE";

        throw publishError;
    }

    return {
        notificationId: notification.id,
        status: notification.status,
        duplicate: false
    };
};

module.exports = {
    createNotification
};