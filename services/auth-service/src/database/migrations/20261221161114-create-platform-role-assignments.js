
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "platform_role_assignments",
      {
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

        assigned_by: {
          type: Sequelize.UUID,
          allowNull: true,

          references: {
            model: "users",
            key: "id"
          },

          onUpdate: "CASCADE",
          onDelete: "SET NULL"
        },

        created_at: {
          type: Sequelize.DATE,
          allowNull: false
        },

        updated_at: {
          type: Sequelize.DATE,
          allowNull: false
        }
      }
    );

    // Prevent duplicate role assignments
    await queryInterface.addIndex(
      "platform_role_assignments",
      ["user_id", "role_id"],
      {
        unique: true,
        name: "platform_role_user_role_unique"
      }
    );

    // Find users assigned to a particular platform role
    await queryInterface.addIndex(
      "platform_role_assignments",
      ["role_id"],
      {
        name: "platform_role_role_id_idx"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable(
      "platform_role_assignments"
    );
  }
};
