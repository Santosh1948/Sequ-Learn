
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("auth_audit_logs", {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

      actor_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "id"
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },

      action: {
        type: Sequelize.STRING(100),
        allowNull: false
      },

      target_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "id"
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },

      metadata: {
        type: Sequelize.JSON,
        allowNull: true
      },

      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex(
      "auth_audit_logs",
      ["actor_user_id"],
      { name: "auth_audit_actor_idx" }
    );

    await queryInterface.addIndex(
      "auth_audit_logs",
      ["target_user_id"],
      { name: "auth_audit_target_idx" }
    );

    await queryInterface.addIndex(
      "auth_audit_logs",
      ["action", "created_at"],
      { name: "auth_audit_action_created_idx" }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("auth_audit_logs");
  }
};
