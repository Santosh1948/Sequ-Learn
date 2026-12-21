
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const AuthAuditLog = sequelize.define(
  "AuthAuditLog",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    actorUserId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "actor_user_id"
    },

    action: {
      type: DataTypes.STRING(100),
      allowNull: false
    },

    targetUserId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "target_user_id"
    },

    metadata: {
      type: DataTypes.JSON,
      allowNull: true
    },

    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at"
    }
  },
  {
    sequelize,
    modelName: "AuthAuditLog",
    tableName: "auth_audit_logs",
    timestamps: false,
    underscored: true
  }
);

module.exports = AuthAuditLog;
