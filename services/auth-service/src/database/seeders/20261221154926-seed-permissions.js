
"use strict";

const crypto = require("crypto");

const permissions = [
  // USER
  ["Read platform identities", "identities.read", "USER"],
  ["Suspend identities", "identities.suspend", "USER"],
  ["Reactivate identities", "identities.reactivate", "USER"],

  // ROLE
  ["Read roles", "roles.read", "ROLE"],
  ["Read role permissions", "roles.permissions.read", "ROLE"],
  ["Update role permissions", "roles.permissions.update", "ROLE"],
  ["Read permission catalogue", "permissions.read", "ROLE"],

  // ORGANIZATION
  ["Read organizations", "organizations.read", "ORGANIZATION"],
  ["Create organizations", "organizations.create", "ORGANIZATION"],
  ["Update organizations", "organizations.update", "ORGANIZATION"],

  // BRANCH
  ["Read branches", "branches.read", "ORGANIZATION"],
  ["Create branches", "branches.create", "ORGANIZATION"],
  ["Update branches", "branches.update", "ORGANIZATION"],

  // DEPARTMENT
  ["Read departments", "departments.read", "ORGANIZATION"],
  ["Create departments", "departments.create", "ORGANIZATION"],
  ["Update departments", "departments.update", "ORGANIZATION"],

  // EMPLOYEE
  ["Read employees", "employees.read", "EMPLOYEE"],
  ["Create employees", "employees.create", "EMPLOYEE"],
  ["Update employees", "employees.update", "EMPLOYEE"],
  ["Deactivate employees", "employees.deactivate", "EMPLOYEE"],
  ["Invite employees", "employees.invite", "EMPLOYEE"],

  // PERFORMANCE
  ["Read performance", "performance.read", "PERFORMANCE"],
  ["Create performance goals", "performance.goals.create", "PERFORMANCE"],
  ["Evaluate performance", "performance.evaluate", "PERFORMANCE"],
  ["Approve performance", "performance.approve", "PERFORMANCE"],
  ["Submit performance feedback", "performance.feedback.submit", "PERFORMANCE"],

  // AUDIT
  ["Read audit logs", "audit.read", "AUDIT"]
];

module.exports = {
  async up(queryInterface) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      const [existingPermissions] =
        await queryInterface.sequelize.query(
          "SELECT permission_key FROM permissions",
          { transaction }
        );

      const existingKeys = new Set(
        existingPermissions.map(item => item.permission_key)
      );

      const now = new Date();

      const records = permissions
        .filter(([, key]) => !existingKeys.has(key))
        .map(([name, permissionKey, module]) => ({
          id: crypto.randomUUID(),
          name,
          permission_key: permissionKey,
          module,
          description: `Allows the user to: ${name.toLowerCase()}`,
          is_active: true,
          created_at: now,
          updated_at: now
        }));

      if (records.length > 0) {
        await queryInterface.bulkInsert(
          "permissions",
          records,
          { transaction }
        );
      }

      await transaction.commit();

      console.log(
        `Inserted ${records.length} permissions`
      );
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete(
      "permissions",
      {
        permission_key: {
          [Sequelize.Op.in]: permissions.map(([, key]) => key)
        }
      }
    );
  }
};
