
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const PERMISSION_MODULE = require("../constants/permission-module");

const Permission = sequelize.define(
  "Permission",
  {
    // Primary Key
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    // Human-readable Permission Name
    name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },

    // Unique Permission Identifier
    permissionKey: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      field: "permission_key"
    },

    // Feature Module
    module: {
      type: DataTypes.ENUM(
        ...Object.values(PERMISSION_MODULE)
      ),
      allowNull: false
    },

    // Permission Description
    description: {
      type: DataTypes.STRING(255),
      allowNull: true
    },

    // Permission Availability
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "is_active"
    }
  },
  {
    sequelize,

    modelName: "Permission",

    tableName: "permissions",

    timestamps: true,

    underscored: true
  }
);

module.exports = Permission;
