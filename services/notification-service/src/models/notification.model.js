const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const Notification = sequelize.define(
    "Notification",
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
            allowNull: false
        },

        idempotencyKey: {
            type: DataTypes.STRING(128),
            allowNull: false,
            unique: true,
            field: "idempotency_key"
        },

        sourceService: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: "source_service"
        },

        notificationType: {
            type: DataTypes.ENUM(
                "ACCOUNT_ACTIVATION",
                "PASSWORD_RESET",
                "EMAIL_VERIFICATION",
                "ORGANIZATION_INVITATION"
            ),
            allowNull: false,
            field: "notification_type"
        },

        recipientEmail: {
            type: DataTypes.STRING(254),
            allowNull: false,
            field: "recipient_email"
        },

        recipientName: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: "recipient_name"
        },

        templateKey: {
            type: DataTypes.STRING(100),
            allowNull: false,
            field: "template_key"
        },

        subject: {
            type: DataTypes.STRING(255),
            allowNull: false
        },

        payloadCiphertext: {
            type: DataTypes.TEXT,
            allowNull: false,
            field: "payload_ciphertext"
        },

        payloadIv: {
            type: DataTypes.STRING(24),
            allowNull: false,
            field: "payload_iv"
        },

        payloadAuthTag: {
            type: DataTypes.STRING(32),
            allowNull: false,
            field: "payload_auth_tag"
        },

        metadata: {
            type: DataTypes.JSON,
            allowNull: true
        },

        status: {
            type: DataTypes.ENUM(
                "PENDING",
                "PROCESSING",
                "SENT",
                "FAILED"
            ),
            allowNull: false,
            defaultValue: "PENDING"
        },

        attemptCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: "attempt_count"
        },

        maxAttempts: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 5,
            field: "max_attempts"
        },

        nextRetryAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: "next_retry_at"
        },

        lastError: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: "last_error"
        },

        providerMessageId: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: "provider_message_id"
        },

        sentAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: "sent_at"
        },

        failedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: "failed_at"
        }
    },
    {
        tableName: "notifications",
        timestamps: true,
        underscored: true
    }
);

module.exports = Notification;