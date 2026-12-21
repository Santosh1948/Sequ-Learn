
"use strict";

const crypto = require("crypto");

const roles = [
  {
    name: "Super Admin",
    code: "SUPER_ADMIN",
    description: "Full platform administration",
    scope_type: "PLATFORM",
    is_system: true,
    is_active: true
  },
  {
    name: "Organization Admin",
    code: "ORG_ADMIN",
    description: "Manages an assigned organization",
    scope_type: "ORGANIZATION",
    is_system: true,
    is_active: true
  },
  {
    name: "Branch Admin",
    code: "BRANCH_ADMIN",
    description: "Manages an assigned branch",
    scope_type: "ORGANIZATION",
    is_system: true,
    is_active: true
  },
  {
    name: "Human Resources",
    code: "HR",
    description: "Manages employee and HR operations",
    scope_type: "ORGANIZATION",
    is_system: true,
    is_active: true
  },
  {
    name: "Manager",
    code: "MANAGER",
    description: "Manages assigned teams and performance",
    scope_type: "ORGANIZATION",
    is_system: true,
    is_active: true
  },
  {
    name: "Employee",
    code: "EMPLOYEE",
    description: "Accesses personal employee information",
    scope_type: "ORGANIZATION",
    is_system: true,
    is_active: true
  }
];

module.exports = {
  async up(queryInterface) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      const [existingRoles] =
        await queryInterface.sequelize.query(
          "SELECT code FROM roles",
          { transaction }
        );

      const existingCodes = new Set(
        existingRoles.map(role => role.code)
      );

      const now = new Date();

      const newRoles = roles
        .filter(role => !existingCodes.has(role.code))
        .map(role => ({
          id: crypto.randomUUID(),
          ...role,
          created_at: now,
          updated_at: now
        }));

      if (newRoles.length > 0) {
        await queryInterface.bulkInsert(
          "roles",
          newRoles,
          { transaction }
        );
      }

      await transaction.commit();

      console.log(
        `Inserted ${newRoles.length} system roles`
      );
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete(
      "roles",
      {
        code: {
          [Sequelize.Op.in]: roles.map(role => role.code)
        }
      }
    );
  }
};
