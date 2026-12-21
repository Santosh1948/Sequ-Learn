
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // Create junction table
    await queryInterface.createTable("role_permissions", {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

      role_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "roles",
          key: "id"
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
      },

      permission_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "permissions",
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

    // Prevent duplicate role-permission assignments
    await queryInterface.addIndex(
      "role_permissions",
      ["role_id", "permission_id"],
      {
        unique: true,
        name: "role_permissions_role_permission_unique"
      }
    );

    // Optimize queries that search by permission
    await queryInterface.addIndex(
      "role_permissions",
      ["permission_id"],
      {
        name: "role_permissions_permission_id_idx"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("role_permissions");
  }
};
