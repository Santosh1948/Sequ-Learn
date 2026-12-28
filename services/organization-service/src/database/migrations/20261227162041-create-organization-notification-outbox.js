"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "organization_notification_outbox",
      {
        id: {
          type: Sequelize.UUID,
          primaryKey: true,
          allowNull: false,
        },

        organization_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: "organizations",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },

        invitation_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: {
            model: "organization_invitations",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },

        event_type: {
          type: Sequelize.STRING(80),
          allowNull: false,
        },

        idempotency_key: {
          type: Sequelize.STRING(120),
          allowNull: false,
          unique: true,
        },

        // AES-256-GCM encrypted JSON payload.
        payload_ciphertext: {
          type: Sequelize.TEXT("long"),
          allowNull: false,
        },

        payload_iv: {
          type: Sequelize.STRING(24),
          allowNull: false,
        },

        payload_auth_tag: {
          type: Sequelize.STRING(32),
          allowNull: false,
        },

        status: {
          type: Sequelize.ENUM(
            "PENDING",
            "PROCESSING",
            "SUBMITTED",
            "FAILED",
            "CANCELLED"
          ),
          allowNull: false,
          defaultValue: "PENDING",
        },

        attempt_count: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },

        max_attempts: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 5,
        },

        next_retry_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },

        locked_at: {
          type: Sequelize.DATE,
          allowNull: true,
        },

        submitted_at: {
          type: Sequelize.DATE,
          allowNull: true,
        },

        last_error: {
          type: Sequelize.TEXT,
          allowNull: true,
        },

        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },

        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      }
    );

    await queryInterface.addIndex(
      "organization_notification_outbox",
      ["status", "next_retry_at"],
      {
        name: "idx_org_outbox_status_retry",
      }
    );

    await queryInterface.addIndex(
      "organization_notification_outbox",
      ["status", "locked_at"],
      {
        name: "idx_org_outbox_status_locked",
      }
    );

    await queryInterface.addIndex(
      "organization_notification_outbox",
      ["organization_id", "created_at"],
      {
        name: "idx_org_outbox_organization_created",
      }
    );

    await queryInterface.addIndex(
      "organization_notification_outbox",
      ["invitation_id"],
      {
        name: "idx_org_outbox_invitation",
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable(
      "organization_notification_outbox"
    );
  },
};