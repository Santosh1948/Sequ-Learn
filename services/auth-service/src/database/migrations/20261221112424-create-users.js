"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("users", {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

      first_name: {
        type: Sequelize.STRING(50),
        allowNull: false
      },

      last_name: {
        type: Sequelize.STRING(50),
        allowNull: false
      },

      email: {
        type: Sequelize.STRING(254),
        allowNull: false
      },

      password_hash: {
        type: Sequelize.STRING(255),
        allowNull: false
      },

      is_email_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        allowNull: false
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

    await queryInterface.addIndex(
      "users",
      ["email"],
      {
        unique: true,
        name: "users_email_unique"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("users");
  }
};