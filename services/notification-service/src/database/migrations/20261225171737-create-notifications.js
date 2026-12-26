"use strict";

const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        await queryInterface.createTable("notifications", {
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
                allowNull: false
            },

            idempotency_key: {
                type: DataTypes.STRING(128),
                allowNull: false,
                unique: true
            },

            source_service: {
                type: DataTypes.STRING(50),
                allowNull: false
            },

            notification_type: {
                type: DataTypes.ENUM(
                    "ACCOUNT_ACTIVATION",
                    "PASSWORD_RESET",
                    "EMAIL_VERIFICATION"
                ),
                allowNull: false
            },

            recipient_email: {
                type: DataTypes.STRING(254),
                allowNull: false
            },

            recipient_name: {
                type: DataTypes.STRING(100),
                allowNull: true
            },

            template_key: {
                type: DataTypes.STRING(100),
                allowNull: false
            },

            subject: {
                type: DataTypes.STRING(255),
                allowNull: false
            },

            payload_ciphertext: {
                type: DataTypes.TEXT,
                allowNull: false
            },

            payload_iv: {
                type: DataTypes.STRING(24),
                allowNull: false
            },

            payload_auth_tag: {
                type: DataTypes.STRING(32),
                allowNull: false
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

            attempt_count: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0
            },

            max_attempts: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 5
            },

            next_retry_at: {
                type: DataTypes.DATE,
                allowNull: true
            },

            last_error: {
                type: DataTypes.TEXT,
                allowNull: true
            },

            provider_message_id: {
                type: DataTypes.STRING(255),
                allowNull: true
            },

            sent_at: {
                type: DataTypes.DATE,
                allowNull: true
            },

            failed_at: {
                type: DataTypes.DATE,
                allowNull: true
            },

            created_at: {
                type: DataTypes.DATE,
                allowNull: false
            },

            updated_at: {
                type: DataTypes.DATE,
                allowNull: false
            }
        });

        // Prevent duplicate notification requests.
        await queryInterface.addIndex(
            "notifications",
            ["idempotency_key"],
            {
                name: "uq_notifications_idempotency_key",
                unique: true
            }
        );

        // Helps the worker find notifications ready for processing.
        await queryInterface.addIndex(
            "notifications",
            ["status", "next_retry_at"],
            {
                name: "idx_notifications_status_retry"
            }
        );

        // Helps search delivery history by recipient.
        await queryInterface.addIndex(
            "notifications",
            ["recipient_email", "created_at"],
            {
                name: "idx_notifications_recipient_created"
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable("notifications");
    }
};