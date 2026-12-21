
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const PlatformRoleAssignment = sequelize.define(
  "PlatformRoleAssignment",
  {
    // Primary Key
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    // User Reference
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id"
    },

    // Role Reference
    roleId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "role_id"
    },

    // Administrator who assigned the role
    // NULL is allowed only for initial bootstrap
    assignedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "assigned_by"
    }
  },
  {
    sequelize,

    modelName: "PlatformRoleAssignment",

    tableName: "platform_role_assignments",

    timestamps: true,

    underscored: true,

    indexes: [
      {
        unique: true,
        fields: ["user_id", "role_id"],
        name: "platform_role_user_role_unique"
      },
      {
        fields: ["role_id"],
        name: "platform_role_role_id_idx"
      }
    ]
  }
);

module.exports = PlatformRoleAssignment;
