const sendEmailNotification = async ({
  idempotencyKey,
  ...payload
}) => {
  const notificationUrl =
    process.env.NOTIFICATION_INTERNAL_URL;

  const internalToken =
    process.env.NOTIFICATION_INTERNAL_TOKEN;

  if (!notificationUrl || !internalToken) {
    const error = new Error(
      "Notification Service integration is not configured."
    );

    error.retryable = false;
    throw error;
  }

  let response;

  try {
    response = await fetch(
      `${notificationUrl.replace(/\/+$/, "")}/internal/v1/notifications/email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Internal-Service": "organization-service",
          "X-Internal-Service-Token": internalToken,
        },
        body: JSON.stringify({
          ...payload,
          idempotencyKey,
        }),
        signal: AbortSignal.timeout(5000),
      }
    );
  } catch {
    const error = new Error(
      "Notification Service connection failed."
    );

    error.retryable = true;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(
      "Notification Service rejected the email submission."
    );

    error.statusCode = response.status;

    // Retry rate limits, timeouts and server errors.
    // Invalid credentials and invalid requests require intervention.
    error.retryable =
      response.status === 408 ||
      response.status === 429 ||
      response.status >= 500;

    throw error;
  }

  return {
    accepted: true,
  };
};

module.exports = {
  sendEmailNotification,
};
