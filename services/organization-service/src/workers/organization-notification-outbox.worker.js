const { Op } = require("sequelize");

const {
  sequelize,
  OrganizationInvitation,
  OrganizationNotificationOutbox,
} = require("../models");

const INVITATION_STATUS = require(
  "../constants/invitation-status"
);

const OUTBOX_STATUS = require(
  "../constants/notification-outbox-status"
);

const AUDIT_ACTION = require("../constants/audit-action");

const auditLogService = require(
  "../services/audit-log.service"
);

const notificationClient = require(
  "../services/notification-client.service"
);

const {
  decryptPayload,
} = require("../utils/notification-payload-encryption.util");

const {
  hashInvitationToken,
} = require("../utils/invitation-token.util");

const POLL_INTERVAL_MS = 5000;
const PROCESSING_LEASE_MS = 60 * 1000;
const BASE_RETRY_DELAY_MS = 10 * 1000;

let stopRequested = false;

const delay = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * Recover events left in PROCESSING after a worker crash.
 *
 * The same idempotency key is retained, so retrying an event
 * already accepted by Notification Service will not create
 * another notification record.
 */
const recoverStaleProcessingItems = async () => {
  const staleBefore = new Date(
    Date.now() - PROCESSING_LEASE_MS
  );

  const now = new Date();

  await sequelize.transaction(async (transaction) => {
    const staleItems =
      await OrganizationNotificationOutbox.findAll({
        where: {
          status: OUTBOX_STATUS.PROCESSING,
          lockedAt: {
            [Op.lte]: staleBefore,
          },
        },
        order: [["lockedAt", "ASC"]],
        limit: 20,
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

    for (const item of staleItems) {
      item.lockedAt = null;
      item.lastError = "Worker lease expired; event recovered.";

      if (item.attemptCount >= item.maxAttempts) {
        item.status = OUTBOX_STATUS.FAILED;
      } else {
        item.status = OUTBOX_STATUS.PENDING;
        item.nextRetryAt = now;
      }

      await item.save({ transaction });
    }
  });
};

/**
 * Atomically claim one pending event.
 */
const claimNextOutboxItem = async () => {
  return sequelize.transaction(async (transaction) => {
    const item =
      await OrganizationNotificationOutbox.findOne({
        where: {
          status: OUTBOX_STATUS.PENDING,
          nextRetryAt: {
            [Op.lte]: new Date(),
          },
        },
        order: [
          ["createdAt", "ASC"],
          ["id", "ASC"],
        ],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

    if (!item) {
      return null;
    }

    item.status = OUTBOX_STATUS.PROCESSING;
    item.attemptCount += 1;
    item.lockedAt = new Date();

    await item.save({ transaction });

    // Return a plain snapshot, rather than keeping the DB transaction
    // open while communicating with Notification Service.
    return item.get({ plain: true });
  });
};

/**
 * Cancel an outbox event when its invitation is no longer usable.
 *
 * If the invitation has passed its expiry time, update the invitation
 * and create the SYSTEM audit event in the same transaction.
 */
const cancelUnavailableInvitation = async (
  outboxItem,
  expectedTokenHash
) => {
  return sequelize.transaction(async (transaction) => {
    const invitation =
      await OrganizationInvitation.findOne({
        where: {
          id: outboxItem.invitationId,
          organizationId: outboxItem.organizationId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

    const outboxItemLocked =
      await OrganizationNotificationOutbox.findByPk(
        outboxItem.id,
        {
          transaction,
          lock: transaction.LOCK.UPDATE,
        }
      );

    if (
      !outboxItemLocked ||
      outboxItemLocked.status !== OUTBOX_STATUS.PROCESSING
    ) {
      return true;
    }

    if (
      invitation &&
      invitation.status === INVITATION_STATUS.PENDING &&
      invitation.tokenHash !== expectedTokenHash
    ) {
      outboxItemLocked.status = OUTBOX_STATUS.CANCELLED;
      outboxItemLocked.lockedAt = null;
      outboxItemLocked.lastError =
        "Invitation token has been rotated.";

      await outboxItemLocked.save({ transaction });

      return true;
    }

    if (!invitation) {
      outboxItemLocked.status = OUTBOX_STATUS.CANCELLED;
      outboxItemLocked.lockedAt = null;
      outboxItemLocked.lastError =
        "Invitation no longer exists.";

      await outboxItemLocked.save({ transaction });

      return true;
    }

    if (
      invitation.status === INVITATION_STATUS.PENDING &&
      invitation.expiresAt <= new Date()
    ) {
      invitation.status = INVITATION_STATUS.EXPIRED;

      await invitation.save({ transaction });

      await auditLogService.writeAuditLog({
        organizationId: invitation.organizationId,
        actorType: "SYSTEM",
        action: AUDIT_ACTION.INVITATION_EXPIRED,
        entityType: "INVITATION",
        entityId: invitation.id,
        beforeData: {
          status: INVITATION_STATUS.PENDING,
        },
        afterData: {
          status: INVITATION_STATUS.EXPIRED,
        },
        transaction,
      });
    }

    if (invitation.status !== INVITATION_STATUS.PENDING) {
      outboxItemLocked.status = OUTBOX_STATUS.CANCELLED;
      outboxItemLocked.lockedAt = null;
      outboxItemLocked.lastError =
        "Invitation is no longer pending.";

      await outboxItemLocked.save({ transaction });

      return true;
    }

    return false;
  });
};

/**
 * Mark an outbox event as submitted.
 */
const markOutboxSubmitted = async (outboxId) => {
  await OrganizationNotificationOutbox.update(
    {
      status: OUTBOX_STATUS.SUBMITTED,
      submittedAt: new Date(),
      lockedAt: null,
      lastError: null,
    },
    {
      where: {
        id: outboxId,
        status: OUTBOX_STATUS.PROCESSING,
      },
    }
  );
};

/**
 * Schedule a retry or mark the event permanently failed.
 */
const markOutboxFailed = async (outboxItem, error) => {
  const retryable = error.retryable !== false;

  const canRetry =
    retryable &&
    outboxItem.attemptCount < outboxItem.maxAttempts;

  const retryDelay =
    BASE_RETRY_DELAY_MS *
    (2 ** Math.max(0, outboxItem.attemptCount - 1));

  await OrganizationNotificationOutbox.update(
    {
      status: canRetry
        ? OUTBOX_STATUS.PENDING
        : OUTBOX_STATUS.FAILED,

      nextRetryAt: canRetry
        ? new Date(Date.now() + retryDelay)
        : outboxItem.nextRetryAt,

      lockedAt: null,

      // Only store the safe error message.
      // Never store decrypted payload or invitation URL.
      lastError: String(error.message || "Notification submission failed.")
        .slice(0, 1000),
    },
    {
      where: {
        id: outboxItem.id,
        status: OUTBOX_STATUS.PROCESSING,
      },
    }
  );
};

/**
 * Process one claimed event.
 */
const processOutboxItem = async (outboxItem) => {
  try {
    const payload = decryptPayload({
      payloadCiphertext: outboxItem.payloadCiphertext,
      payloadIv: outboxItem.payloadIv,
      payloadAuthTag: outboxItem.payloadAuthTag,
    });

    let expectedTokenHash;

    try {
      const invitationUrl = new URL(
        payload.templateData.invitationUrl
      );

      const rawToken = invitationUrl.searchParams.get("token");

      if (!rawToken) {
        throw new Error("Invitation token is missing.");
      }

      expectedTokenHash = hashInvitationToken(rawToken);
    } catch {
      const error = new Error(
        "Invalid invitation notification payload."
      );

      error.retryable = false;
      throw error;
    }

    // The worker must not submit notifications for superseded tokens.
    const cancelled = await cancelUnavailableInvitation(
      outboxItem,
      expectedTokenHash
    );

    if (cancelled) {
      return;
    }

    await notificationClient.sendEmailNotification({
      ...payload,
      idempotencyKey: outboxItem.idempotencyKey,
    });

    await markOutboxSubmitted(outboxItem.id);
  } catch (error) {
    await markOutboxFailed(outboxItem, error);

    // Do not log payload, recipient email, invitation URL or token.
    console.error("Organization notification outbox attempt failed.", {
      outboxId: outboxItem.id,
      attemptCount: outboxItem.attemptCount,
      retryable: error.retryable !== false,
      message: error.message,
    });
  }
};

/**
 * Worker main loop.
 */
const start = async () => {
  stopRequested = false;

  while (!stopRequested) {
    try {
      await recoverStaleProcessingItems();

      const outboxItem = await claimNextOutboxItem();

      if (!outboxItem) {
        await delay(POLL_INTERVAL_MS);
        continue;
      }

      await processOutboxItem(outboxItem);
    } catch (error) {
      console.error("Organization notification worker error.", {
        message: error.message,
      });

      await delay(POLL_INTERVAL_MS);
    }
  }
};

const stop = () => {
  stopRequested = true;
};

module.exports = {
  start,
  stop,
};
