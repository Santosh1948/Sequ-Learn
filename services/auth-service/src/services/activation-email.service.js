const notificationClient = require(
  "./notification-client.service"
);

const createActivationUrl = (rawToken) => {
  const frontendUrl = process.env.FRONTEND_URL;

  if (!frontendUrl) {
    const error = new Error(
      "Frontend URL is not configured."
    );
    error.statusCode = 500;
    throw error;
  }

  const baseUrl = new URL(frontendUrl);

  if (process.env.NODE_ENV === "production") {
    if (baseUrl.protocol !== "https:") {
      throw new Error(
        "Production activation URLs must use HTTPS."
      );
    }
  } else {
    const isLocalHost = [
      "localhost",
      "127.0.0.1",
      "::1",
    ].includes(baseUrl.hostname);

    if (
      baseUrl.protocol !== "https:" &&
      !(baseUrl.protocol === "http:" && isLocalHost)
    ) {
      throw new Error(
        "Development activation URL must use localhost or HTTPS."
      );
    }
  }

  const activationUrl = new URL(
    "/activate-account",
    baseUrl
  );

  activationUrl.searchParams.set("token", rawToken);

  return activationUrl.toString();
};

const sendAccountActivationEmail = async ({
  user,
  invitation,
  rawToken,
}) => {
  if (
    !user ||
    !user.email ||
    !invitation ||
    !invitation.id ||
    !invitation.expiresAt ||
    !rawToken
  ) {
    throw new Error(
      "Invalid account activation email data."
    );
  }

  const activationUrl = createActivationUrl(rawToken);

  // Match the existing Notification Service schema (1..72 integer hours).
  const msRemaining =
    new Date(invitation.expiresAt).getTime() - Date.now();
  const expiresInHours = Math.min(
    72,
    Math.max(1, Math.ceil(msRemaining / (60 * 60 * 1000)))
  );

  // The token hash distinguishes this invitation-token version.
  // Reusing this key for the same token makes submission idempotent.
  const idempotencyKey =
    `account-activation:${invitation.id}:` +
    invitation.tokenHash.slice(0, 16);

  return notificationClient.sendEmailNotification({
    notificationType: "ACCOUNT_ACTIVATION",
    recipientEmail: user.email,
    recipientName: user.firstName || "there",
    templateKey: "account-activation",
    idempotencyKey,
    templateData: {
      activationUrl,
      expiresInHours,
    },
  });
};

module.exports = {
  sendAccountActivationEmail,
};
