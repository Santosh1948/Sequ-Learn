"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn(
      "organization_invitations",
      "revoked_by_user_id",
      {
        type: Sequelize.UUID,
        allowNull: true,
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.removeColumn(
      "organization_invitations",
      "revoked_by_user_id"
    );
  },
};