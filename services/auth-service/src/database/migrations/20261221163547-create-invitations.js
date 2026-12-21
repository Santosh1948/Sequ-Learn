
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("invitations", {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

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

      // Owned by Organization Service.
      // No cross-service foreign key.
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },

      // Owned by Employee Service.
      // No cross-service foreign key.
      employee_id: {
        type: Sequelize.UUID,
        allowNull: false
      },

      invitation_type: {
        type: Sequelize.ENUM(
          "ACCOUNT_ACTIVATION",
          "ORGANIZATION_JOIN"
        ),
        allowNull: false
      },

      invited_by_user_id: {
        type: Sequelize.UUID,
        allowNull: true,

        references: {
          model: "users",
          key: "id"
        },

        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      },

      token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },

      status: {
        type: Sequelize.ENUM(
          "PENDING",
          "ACCEPTED",
          "REVOKED",
          "EXPIRED"
        ),
        allowNull: false,
        defaultValue: "PENDING"
      },

      expires_at: {
        type: Sequelize.DATE,
        allowNull: false
      },

      accepted_at: {
        type: Sequelize.DATE,
        allowNull: true
      },

      revoked_at: {
        type: Sequelize.DATE,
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

    // One invitation token hash must identify one record.
    await queryInterface.addIndex(
      "invitations",
      ["token_hash"],
      {
        unique: true,
        name: "invitations_token_hash_unique"
      }
    );

    // Find invitations belonging to a user.
    await queryInterface.addIndex(
      "invitations",
      ["user_id"],
      {
        name: "invitations_user_id_idx"
      }
    );

    // Find invitations for an employee in an organization.
    await queryInterface.addIndex(
      "invitations",
      ["organization_id", "employee_id"],
      {
        name: "invitations_org_employee_idx"
      }
    );

    // Find pending or expired invitations efficiently.
    await queryInterface.addIndex(
      "invitations",
      ["status", "expires_at"],
      {
        name: "invitations_status_expires_idx"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("invitations");
  }
};
