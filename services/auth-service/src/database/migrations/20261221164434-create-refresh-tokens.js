
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("refresh_tokens", {
      // Primary Key
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

      // Session Foreign Key
      session_id: {
        type: Sequelize.UUID,
        allowNull: false,

        references: {
          model: "sessions",
          key: "id"
        },

        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
      },

      // SHA-256 token hash
      token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },

      // Expiration
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false
      },

      // Rotation timestamp
      used_at: {
        type: Sequelize.DATE,
        allowNull: true
      },

      // Revocation timestamp
      revoked_at: {
        type: Sequelize.DATE,
        allowNull: true
      },

      // Replacement token reference
      replaced_by_id: {
        type: Sequelize.UUID,
        allowNull: true,

        references: {
          model: "refresh_tokens",
          key: "id"
        },

        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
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

    // Token hash must be unique
    await queryInterface.addIndex(
      "refresh_tokens",
      ["token_hash"],
      {
        unique: true,
        name: "refresh_tokens_hash_unique"
      }
    );

    // Find tokens belonging to a particular session
    await queryInterface.addIndex(
      "refresh_tokens",
      ["session_id"],
      {
        name: "refresh_tokens_session_id_idx"
      }
    );

    // Ensure only one previous token points to a replacement
    await queryInterface.addIndex(
      "refresh_tokens",
      ["replaced_by_id"],
      {
        unique: true,
        name: "refresh_tokens_replaced_by_unique"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("refresh_tokens");
  }
};
