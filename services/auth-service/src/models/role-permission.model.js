
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const RolePermission = sequelize.define(
  "RolePermission",
  {
    // Primary Key
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    // Reference to Role
    roleId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "role_id"
    },

    // Reference to Permission
    permissionId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "permission_id"
    }
  },
  {
    sequelize,

    modelName: "RolePermission",

    tableName: "role_permissions",

    timestamps: true,

    underscored: true
  }
);

module.exports = RolePermission;
