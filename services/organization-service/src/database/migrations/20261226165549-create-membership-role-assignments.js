"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("membership_role_assignments", {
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

      membership_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "organization_memberships",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      role_code: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },

      scope_type: {
        type: Sequelize.ENUM("ORGANIZATION", "BRANCH", "DEPARTMENT"),
        allowNull: false,
      },

      // Used to prevent duplicate role assignments for the same scope.
      // Examples: ORGANIZATION, BRANCH:<uuid>, DEPARTMENT:<uuid>
      scope_key: {
        type: Sequelize.STRING(120),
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

      // Global Auth user ID of the person who assigned the role.
      assigned_by_user_id: {
        type: Sequelize.UUID,
        allowNull: false,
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
      "membership_role_assignments",
      ["membership_id", "role_code", "scope_key"],
      {
        unique: true,
        name: "uq_membership_role_scope",
      }
    );

    await queryInterface.addIndex(
      "membership_role_assignments",
      ["organization_id", "role_code"],
      { name: "idx_role_assignment_organization" }
    );

    await queryInterface.addIndex(
      "membership_role_assignments",
      ["membership_id"],
      { name: "idx_role_assignment_membership" }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("membership_role_assignments");
  },
};