
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("permissions", {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

      name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },

      permission_key: {
        type: Sequelize.STRING(100),
        allowNull: false
      },

      module: {
        type: Sequelize.ENUM(
          "AUTH",
          "USER",
          "ROLE",
          "ORGANIZATION",
          "EMPLOYEE",
          "PERFORMANCE",
          "SESSION",
          "AUDIT"
        ),
        allowNull: false
      },

      description: {
        type: Sequelize.STRING(255),
        allowNull: true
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

    // Each permission must have a unique key
    await queryInterface.addIndex(
      "permissions",
      ["permission_key"],
      {
        unique: true,
        name: "permissions_key_unique"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("permissions");
  }
};
