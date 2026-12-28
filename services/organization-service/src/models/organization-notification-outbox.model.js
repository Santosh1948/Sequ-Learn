const { DataTypes } = require("sequelize");

const NOTIFICATION_OUTBOX_STATUS = require(
  "../constants/notification-outbox-status"
);

module.exports = (sequelize) => {
  return sequelize.define(
    "OrganizationNotificationOutbox",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },

      organizationId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "organization_id",
      },

      invitationId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "invitation_id",
      },

      eventType: {
        type: DataTypes.STRING(80),
        allowNull: false,
        field: "event_type",
      },

      idempotencyKey: {
        type: DataTypes.STRING(120),
        allowNull: false,
        unique: true,
        field: "idempotency_key",
      },

      payloadCiphertext: {
        type: DataTypes.TEXT("long"),
        allowNull: false,
        field: "payload_ciphertext",
      },

      payloadIv: {
        type: DataTypes.STRING(24),
        allowNull: false,
        field: "payload_iv",
      },

      payloadAuthTag: {
        type: DataTypes.STRING(32),
        allowNull: false,
        field: "payload_auth_tag",
      },

      status: {
        type: DataTypes.ENUM(
          ...Object.values(NOTIFICATION_OUTBOX_STATUS)
        ),
        allowNull: false,
        defaultValue: NOTIFICATION_OUTBOX_STATUS.PENDING,
      },

      attemptCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "attempt_count",
      },

      maxAttempts: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 5,
        field: "max_attempts",
      },

      nextRetryAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: "next_retry_at",
      },

      lockedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "locked_at",
      },

      submittedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "submitted_at",
      },

      lastError: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "last_error",
      },
    },
    {
      tableName: "organization_notification_outbox",
      timestamps: true,
      underscored: true,
    }
  );
};
