"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn(
      "notifications",
      "notification_type",
      {
        type: Sequelize.ENUM(
          "ACCOUNT_ACTIVATION",
          "EMAIL_VERIFICATION",
          "PASSWORD_RESET",
          "ORGANIZATION_INVITATION"
        ),
        allowNull: false,
      }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn(
      "notifications",
      "notification_type",
      {
        type: Sequelize.ENUM(
          "ACCOUNT_ACTIVATION",
          "EMAIL_VERIFICATION",
          "PASSWORD_RESET"
        ),
        allowNull: false,
      }
    );
  },
};