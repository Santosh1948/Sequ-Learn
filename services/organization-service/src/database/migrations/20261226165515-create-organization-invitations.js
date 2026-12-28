"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("organization_invitations", {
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

      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },

      // Optional global user ID from Auth Service.
      // Null when the invited person has no Auth identity yet.
      invited_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },

      role_code: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },

      branch_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "branches",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      department_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: "departments",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      // Global user ID of the person who sent the invitation.
      invited_by_user_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },

      // Store only the SHA-256 hash, never the raw invitation token.
      token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true,
      },

      status: {
        type: Sequelize.ENUM(
          "PENDING",
          "ACCEPTED",
          "REVOKED",
          "EXPIRED"
        ),
        allowNull: false,
        defaultValue: "PENDING",
      },

      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      accepted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },

      accepted_by_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },

      revoked_at: {
        type: Sequelize.DATE,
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
    });

    await queryInterface.addIndex(
      "organization_invitations",
      ["organization_id", "email", "status"],
      { name: "idx_org_invitation_email_status" }
    );

    await queryInterface.addIndex(
      "organization_invitations",
      ["status", "expires_at"],
      { name: "idx_org_invitation_expiry" }
    );

    await queryInterface.addIndex(
      "organization_invitations",
      ["invited_user_id"],
      { name: "idx_org_invitation_user" }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("organization_invitations");
  },
};