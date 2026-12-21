
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("roles", {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

      name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },

      code: {
        type: Sequelize.STRING(50),
        allowNull: false
      },

      description: {
        type: Sequelize.STRING(255),
        allowNull: true
      },

      scope_type: {
        type: Sequelize.ENUM(
          "PLATFORM",
          "ORGANIZATION"
        ),
        allowNull: false
      },

      is_system: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },

      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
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

    // Prevent duplicate role codes
    await queryInterface.addIndex(
      "roles",
      ["code"],
      {
        unique: true,
        name: "roles_code_unique"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("roles");
  }
};
