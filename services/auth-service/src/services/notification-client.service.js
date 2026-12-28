const crypto = require("crypto");

const sendEmailNotification = async ({
  notificationType,
  recipientEmail,
  recipientName,
  templateKey,
  templateData,
  idempotencyKey,
}) => {
  const notificationUrl =
    process.env.NOTIFICATION_SERVICE_URL;

  const internalToken =
    process.env.NOTIFICATION_SERVICE_TOKEN;

  if (!notificationUrl || !internalToken) {
    const error = new Error(
      "Notification Service integration is not configured."
    );

    error.statusCode = 503;
    throw error;
  }

  if (!idempotencyKey) {
    throw new Error(
      "Notification idempotency key is required."
    );
  }

  const payload = {
    sourceService: "auth-service",
    notificationType,
    recipientEmail,
    ...(recipientName ? { recipientName } : {}),
    templateKey,
    templateData,
    idempotencyKey,
  };

  let response;

  try {
    response = await fetch(
      `${notificationUrl.replace(/\/+$/, "")}/internal/v1/notifications/email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Internal-Service": "auth-service",
          "X-Internal-Service-Token": internalToken,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      }
    );
  } catch (cause) {
    const error = new Error(
      "Unable to communicate with Notification Service."
    );

    error.statusCode = 503;
    error.cause = cause;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(
      "Notification Service rejected the email request."
    );

    error.statusCode = 502;
    throw error;
  }

  return {
    accepted: true,
  };
};

module.exports = {
  sendEmailNotification,
};
