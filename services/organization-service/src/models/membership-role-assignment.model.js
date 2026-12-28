const { DataTypes } = require("sequelize");
const ROLE_SCOPE = require("../constants/role-scope");
const ROLE_ASSIGNMENT_STATUS = require(
  "../constants/role-assignment-status"
);

module.exports = (sequelize) => {
  return sequelize.define(
    "MembershipRoleAssignment",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },

      organizationId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "organization_id",
      },

      membershipId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "membership_id",
      },

      roleCode: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: "role_code",
      },

      scopeType: {
        type: DataTypes.ENUM(...Object.values(ROLE_SCOPE)),
        allowNull: false,
        field: "scope_type",
      },

      scopeKey: {
        type: DataTypes.STRING(120),
        allowNull: false,
        field: "scope_key",
      },

      branchId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "branch_id",
      },

      departmentId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "department_id",
      },

      assignedByUserId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "assigned_by_user_id",
      },

      status: {
        type: DataTypes.ENUM(
          ...Object.values(ROLE_ASSIGNMENT_STATUS)
        ),
        allowNull: false,
        defaultValue: ROLE_ASSIGNMENT_STATUS.ACTIVE,
      },

      revokedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "revoked_at",
      },

      revokedByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "revoked_by_user_id",
      },
      
    },
    {
      tableName: "membership_role_assignments",
      timestamps: true,
      underscored: true,
    }
  );
};