
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");
const ROLE_SCOPE = require("../constants/role-scope");

const Role = sequelize.define(
  "Role",
  {
    // Primary Key
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    // Display Name
    name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },

    // Unique Role Identifier
    code: {
      type: DataTypes.STRING(50),
      allowNull: false
    },

    // Role Description
    description: {
      type: DataTypes.STRING(255),
      allowNull: true
    },

    // Administrative Boundary
    scopeType: {
      type: DataTypes.ENUM(
        ...Object.values(ROLE_SCOPE)
      ),
      allowNull: false,
      field: "scope_type"
    },

    // System-defined or Custom Role
    isSystem: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "is_system"
    },

    // Role Availability
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "is_active"
    }
  },
  {
    sequelize,
    modelName: "Role",
    tableName: "roles",
    timestamps: true,
    underscored: true
  }
);

module.exports = Role;
