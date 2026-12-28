"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("organization_memberships", {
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

      // Global user ID from Auth Service. No cross-service FK.
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },

      status: {
        type: Sequelize.ENUM("ACTIVE", "SUSPENDED", "REMOVED"),
        allowNull: false,
        defaultValue: "ACTIVE",
      },

      joined_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },

      removed_at: {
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
      "organization_memberships",
      ["organization_id", "user_id"],
      {
        unique: true,
        name: "uq_membership_organization_user",
      }
    );

    await queryInterface.addIndex(
      "organization_memberships",
      ["organization_id", "status"],
      { name: "idx_membership_organization_status" }
    );

    await queryInterface.addIndex(
      "organization_memberships",
      ["user_id", "status"],
      { name: "idx_membership_user_status" }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("organization_memberships");
  },
};