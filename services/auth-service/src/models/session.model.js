
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const Session = sequelize.define(
  "Session",
  {
    // Primary Key
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    // Associated User
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id"
    },

    // Device Information
    deviceName: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "device_name"
    },

    // Browser / Client Information
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "user_agent"
    },

    // IPv4 or IPv6 Address
    ipAddress: {
      type: DataTypes.STRING(45),
      allowNull: true,
      field: "ip_address"
    },

    // Last Activity Timestamp
    lastUsedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "last_used_at"
    },

    // Absolute Session Expiration
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "expires_at"
    },

    // Revocation Timestamp
    revokedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
      field: "revoked_at"
    },

    // Reason for Session Revocation
    revocationReason: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "revocation_reason"
    },

    csrfTokenHash: {
    type: DataTypes.STRING(64),
    allowNull: true,
    field: "csrf_token_hash"
},
  },
  {
    sequelize,

    modelName: "Session",

    tableName: "sessions",

    timestamps: true,

    underscored: true,

    indexes: [
      {
        fields: ["user_id", "revoked_at", "expires_at"],
        name: "sessions_user_revoked_expires_idx"
      }
    ]
  }
);

module.exports = Session;
