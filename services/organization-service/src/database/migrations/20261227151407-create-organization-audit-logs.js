"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("organization_audit_logs", {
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

      // USER for actions performed by a user.
      // SYSTEM for automatic operations such as expiration.
      actor_type: {
        type: Sequelize.ENUM("USER", "SYSTEM"),
        allowNull: false,
      },

      // User ID comes from Auth Service. No cross-service FK.
      actor_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },

      action: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },

      entity_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },

      entity_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },

      before_data: {
        type: Sequelize.JSON,
        allowNull: true,
      },

      after_data: {
        type: Sequelize.JSON,
        allowNull: true,
      },

      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
      },

      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex(
      "organization_audit_logs",
      ["organization_id", "created_at"],
      {
        name: "idx_audit_organization_created",
      }
    );

    await queryInterface.addIndex(
      "organization_audit_logs",
      ["organization_id", "entity_type", "entity_id"],
      {
        name: "idx_audit_organization_entity",
      }
    );

    await queryInterface.addIndex(
      "organization_audit_logs",
      ["organization_id", "action"],
      {
        name: "idx_audit_organization_action",
      }
    );

    await queryInterface.addIndex(
      "organization_audit_logs",
      ["actor_user_id", "created_at"],
      {
        name: "idx_audit_actor_created",
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("organization_audit_logs");
  },
};