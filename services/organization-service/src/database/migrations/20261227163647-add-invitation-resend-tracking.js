"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn(
      "organization_invitations",
      "resend_count",
      {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      }
    );

    await queryInterface.addColumn(
      "organization_invitations",
      "last_resent_at",
      {
        type: Sequelize.DATE,
        allowNull: true,
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.removeColumn(
      "organization_invitations",
      "last_resent_at"
    );

    await queryInterface.removeColumn(
      "organization_invitations",
      "resend_count"
    );
  },
};