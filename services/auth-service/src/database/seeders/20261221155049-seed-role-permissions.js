
"use strict";

const crypto = require("crypto");

// SUPER_ADMIN receives every active permission.
// Other roles receive their initial default permissions.

const rolePermissions = {
  ORG_ADMIN: [
    "organizations.read",
    "organizations.update",

    "branches.read",
    "branches.create",
    "branches.update",

    "departments.read",
    "departments.create",
    "departments.update",

    "employees.read",
    "employees.create",
    "employees.update",
    "employees.deactivate",
    "employees.invite",

    "performance.read",
    "performance.approve"
  ],

  BRANCH_ADMIN: [
    "branches.read",
    "branches.create",
    "branches.update",

    "departments.read",
    "departments.create",
    "departments.update",

    "employees.read",
    "employees.create",
    "employees.update",
    "employees.invite",

    "performance.read"
  ],

  HR: [
    "branches.read",
    "departments.read",

    "employees.read",
    "employees.create",
    "employees.update",
    "employees.invite",

    "performance.read"
  ],

  MANAGER: [
    "employees.read",

    "performance.read",
    "performance.goals.create",
    "performance.evaluate"
  ],

  EMPLOYEE: [
    "employees.read",
    "performance.read",
    "performance.feedback.submit"
  ]
};

module.exports = {
  async up(queryInterface) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // Fetch roles
      const [roleRows] =
        await queryInterface.sequelize.query(
          "SELECT id, code, is_active FROM roles",
          { transaction }
        );

      // Fetch active permissions
      const [permissionRows] =
        await queryInterface.sequelize.query(
          `SELECT id, permission_key
           FROM permissions
           WHERE is_active = 1`,
          { transaction }
        );

      const roleMap = new Map(
        roleRows.map(role => [role.code, role])
      );

      const permissionMap = new Map(
        permissionRows.map(permission => [
          permission.permission_key,
          permission.id
        ])
      );

      // Validate required roles
      const requiredRoles = [
        "SUPER_ADMIN",
        ...Object.keys(rolePermissions)
      ];

      const missingRoles = requiredRoles.filter(
        code => !roleMap.has(code) || !roleMap.get(code).is_active
      );

      if (missingRoles.length > 0) {
        throw new Error(
          `Missing or inactive roles: ${missingRoles.join(", ")}`
        );
      }

      // Super Admin receives the complete permission catalogue
      const superAdminPermissions = [
        ...permissionMap.keys()
      ];

      const assignments = {
        ...rolePermissions,
        SUPER_ADMIN: superAdminPermissions
      };

      // Validate permission definitions
      const requiredPermissions = [
        ...new Set(Object.values(assignments).flat())
      ];

      const missingPermissions = requiredPermissions.filter(
        key => !permissionMap.has(key)
      );

      if (missingPermissions.length > 0) {
        throw new Error(
          `Missing permissions: ${missingPermissions.join(", ")}`
        );
      }

      // Get existing assignments
      const [existingRows] =
        await queryInterface.sequelize.query(
          `SELECT role_id, permission_id
           FROM role_permissions`,
          { transaction }
        );

      const existingPairs = new Set(
        existingRows.map(row =>
          `${row.role_id}:${row.permission_id}`
        )
      );

      const now = new Date();
      const records = [];

      for (const [roleCode, permissionKeys] of Object.entries(assignments)) {
        const roleId = roleMap.get(roleCode).id;

        for (const permissionKey of permissionKeys) {
          const permissionId = permissionMap.get(permissionKey);

          const pairKey = `${roleId}:${permissionId}`;

          if (existingPairs.has(pairKey)) {
            continue;
          }

          records.push({
            id: crypto.randomUUID(),
            role_id: roleId,
            permission_id: permissionId,
            created_at: now,
            updated_at: now
          });

          existingPairs.add(pairKey);
        }
      }

      if (records.length > 0) {
        await queryInterface.bulkInsert(
          "role_permissions",
          records,
          { transaction }
        );
      }

      await transaction.commit();

      console.log(
        `Inserted ${records.length} role-permission assignments`
      );
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      const [roles] =
        await queryInterface.sequelize.query(
          "SELECT id, code FROM roles",
          { transaction }
        );

      const [permissions] =
        await queryInterface.sequelize.query(
          "SELECT id, permission_key FROM permissions",
          { transaction }
        );

      const roleMap = new Map(
        roles.map(role => [role.code, role.id])
      );

      const permissionMap = new Map(
        permissions.map(permission => [
          permission.permission_key,
          permission.id
        ])
      );

      const assignments = {
        ...rolePermissions,
        SUPER_ADMIN: [...permissionMap.keys()]
      };

      const conditions = [];

      for (const [roleCode, permissionKeys] of Object.entries(assignments)) {
        const roleId = roleMap.get(roleCode);

        if (!roleId) continue;

        for (const key of permissionKeys) {
          const permissionId = permissionMap.get(key);

          if (permissionId) {
            conditions.push({
              role_id: roleId,
              permission_id: permissionId
            });
          }
        }
      }

      if (conditions.length > 0) {
        await queryInterface.bulkDelete(
          "role_permissions",
          {
            [Sequelize.Op.or]: conditions
          },
          { transaction }
        );
      }

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};
