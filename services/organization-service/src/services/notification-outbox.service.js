const crypto = require("crypto");

const {
  OrganizationNotificationOutbox,
} = require("../models");

const NOTIFICATION_OUTBOX_STATUS = require(
  "../constants/notification-outbox-status"
);

const {
  encryptPayload,
} = require("../utils/notification-payload-encryption.util");

const createInvitationEmailOutbox = async ({
  organizationId,
  invitationId,
  recipientEmail,
  organizationName,
  roleCode,
  rawToken,
  expiresAt,
  transaction,
}) => {
  if (!transaction) {
    throw new Error(
      "Outbox creation requires an existing database transaction."
    );
  }

  if (
    !organizationId ||
    !invitationId ||
    !recipientEmail ||
    !organizationName ||
    !roleCode ||
    !rawToken ||
    !expiresAt
  ) {
    throw new Error(
      "Required organization invitation notification data is missing."
    );
  }

  const frontendUrl = process.env.FRONTEND_URL;

  if (!frontendUrl) {
    throw new Error("Frontend URL is not configured.");
  }

  const baseUrl = new URL(frontendUrl);

  if (process.env.NODE_ENV === "production") {
    if (baseUrl.protocol !== "https:") {
      throw new Error(
        "Production invitation URLs must use HTTPS."
      );
    }
  } else {
    const isLocalhost = [
      "localhost",
      "127.0.0.1",
      "::1",
    ].includes(baseUrl.hostname);

    if (
      baseUrl.protocol !== "https:" &&
      !(baseUrl.protocol === "http:" && isLocalhost)
    ) {
      throw new Error(
        "Development invitation URLs must use localhost or HTTPS."
      );
    }
  }

  const invitationUrl = new URL(
    "/accept-organization-invitation",
    baseUrl
  );

  invitationUrl.searchParams.set("token", rawToken);

  // Each outbox event has its own stable idempotency key.
  const outboxId = crypto.randomUUID();

  const idempotencyKey =
    `organization-invitation:${outboxId}`;

  const payload = {
    sourceService: "organization-service",
    notificationType: "ORGANIZATION_INVITATION",
    recipientEmail,
    templateKey: "organization-invitation",
    templateData: {
      organizationName,
      roleCode,
      invitationUrl: invitationUrl.toString(),
      expiresAt: new Date(expiresAt).toISOString(),
    },
  };

  // The raw invitation token exists only in memory before encryption.
  const encryptedPayload = encryptPayload(payload);

  return OrganizationNotificationOutbox.create(
    {
      id: outboxId,
      organizationId,
      invitationId,
      eventType: "ORGANIZATION_INVITATION_EMAIL",
      idempotencyKey,
      ...encryptedPayload,
      status: NOTIFICATION_OUTBOX_STATUS.PENDING,
      attemptCount: 0,
      maxAttempts: 5,
      nextRetryAt: new Date(),
      lockedAt: null,
      submittedAt: null,
      lastError: null,
    },
    { transaction }
  );
};

module.exports = {
  createInvitationEmailOutbox,
};
