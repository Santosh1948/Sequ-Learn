
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Add account lifecycle status
    await queryInterface.addColumn("users", "account_status", {
      type: Sequelize.ENUM(
        "PENDING_ACTIVATION",
        "ACTIVE",
        "SUSPENDED",
        "DEACTIVATED"
      ),
      allowNull: false,
      defaultValue: "PENDING_ACTIVATION"
    });

    // 2. Add email verification timestamp
    await queryInterface.addColumn("users", "email_verified_at", {
      type: Sequelize.DATE,
      allowNull: true,
      defaultValue: null
    });

    // 3. Preserve existing email verification information
    await queryInterface.sequelize.query(`
      UPDATE users
      SET
        account_status = CASE
          WHEN is_email_verified = 1 THEN 'ACTIVE'
          ELSE 'PENDING_ACTIVATION'
        END,
        email_verified_at = CASE
          WHEN is_email_verified = 1 THEN updated_at
          ELSE NULL
        END
    `);

    // 4. Allow password to remain NULL until activation
    await queryInterface.changeColumn("users", "password_hash", {
      type: Sequelize.STRING(255),
      allowNull: true
    });

    // 5. Remove the old boolean column
    await queryInterface.removeColumn(
      "users",
      "is_email_verified"
    );
  },

  async down(queryInterface, Sequelize) {
    // Check whether rollback would lose information
    const [rows] = await queryInterface.sequelize.query(`
      SELECT COUNT(*) AS total
      FROM users
      WHERE
        password_hash IS NULL
        OR account_status IN ('SUSPENDED', 'DEACTIVATED')
        OR (account_status = 'ACTIVE' AND email_verified_at IS NULL)
    `);

    if (Number(rows[0].total) > 0) {
      throw new Error(
        "Rollback blocked: existing account data cannot " +
        "be represented by the previous users schema."
      );
    }

    // Restore old email verification column
    await queryInterface.addColumn("users", "is_email_verified", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false
    });

    await queryInterface.sequelize.query(`
      UPDATE users
      SET is_email_verified = CASE
        WHEN email_verified_at IS NOT NULL THEN 1
        ELSE 0
      END
    `);

    // Restore old password constraint
    await queryInterface.changeColumn("users", "password_hash", {
      type: Sequelize.STRING(255),
      allowNull: false
    });

    // Remove newly introduced columns
    await queryInterface.removeColumn(
      "users",
      "email_verified_at"
    );

    await queryInterface.removeColumn(
      "users",
      "account_status"
    );
  }
};
