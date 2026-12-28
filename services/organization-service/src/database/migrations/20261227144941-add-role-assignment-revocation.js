"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn(
      "membership_role_assignments",
      "status",
      {
        type: Sequelize.ENUM("ACTIVE", "REVOKED"),
        allowNull: false,
        defaultValue: "ACTIVE",
      }
    );

    await queryInterface.addColumn(
      "membership_role_assignments",
      "revoked_at",
      {
        type: Sequelize.DATE,
        allowNull: true,
      }
    );

    await queryInterface.addColumn(
      "membership_role_assignments",
      "revoked_by_user_id",
      {
        type: Sequelize.UUID,
        allowNull: true,
      }
    );

    // Remove the old unique index because revoked assignments
    // must be allowed to be assigned again later.
    await queryInterface.removeIndex(
      "membership_role_assignments",
      "uq_membership_role_scope"
    );

    // Keep a normal index for efficient role lookups.
    // Active assignment uniqueness will be enforced inside
    // a transaction while locking the membership row.
    await queryInterface.addIndex(
      "membership_role_assignments",
      ["membership_id", "role_code", "scope_key", "status"],
      {
        name: "idx_membership_role_scope_status",
      }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex(
      "membership_role_assignments",
      "idx_membership_role_scope_status"
    );

    await queryInterface.removeColumn(
      "membership_role_assignments",
      "revoked_by_user_id"
    );

    await queryInterface.removeColumn(
      "membership_role_assignments",
      "revoked_at"
    );

    await queryInterface.removeColumn(
      "membership_role_assignments",
      "status"
    );

    // This rollback can fail if duplicate assignments were
    // created after the original unique index was removed.
    await queryInterface.addIndex(
      "membership_role_assignments",
      ["membership_id", "role_code", "scope_key"],
      {
        unique: true,
        name: "uq_membership_role_scope",
      }
    );
  },
};