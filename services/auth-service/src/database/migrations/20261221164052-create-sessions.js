
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("sessions", {
      // Primary Key
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

      // User Reference
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,

        references: {
          model: "users",
          key: "id"
        },

        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
      },

      device_name: {
        type: Sequelize.STRING(100),
        allowNull: true
      },

      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true
      },

      ip_address: {
        type: Sequelize.STRING(45),
        allowNull: true
      },

      last_used_at: {
        type: Sequelize.DATE,
        allowNull: false
      },

      expires_at: {
        type: Sequelize.DATE,
        allowNull: false
      },

      revoked_at: {
        type: Sequelize.DATE,
        allowNull: true
      },

      revocation_reason: {
        type: Sequelize.STRING(100),
        allowNull: true
      },

      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },

      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Find active or expired sessions for a user
    await queryInterface.addIndex(
      "sessions",
      ["user_id", "revoked_at", "expires_at"],
      {
        name: "sessions_user_revoked_expires_idx"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("sessions");
  }
};
