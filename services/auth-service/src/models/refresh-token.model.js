
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const RefreshToken = sequelize.define(
  "RefreshToken",
  {
    // Primary Key
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    // Associated Device Session
    sessionId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "session_id"
    },

    // SHA-256 hash of the raw refresh token
    tokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      field: "token_hash"
    },

    // Refresh Token Expiration
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "expires_at"
    },

    // Token Rotation Timestamp
    usedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
      field: "used_at"
    },

    // Token Revocation Timestamp
    revokedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
      field: "revoked_at"
    },

    // Reference to replacement refresh token
    replacedById: {
      type: DataTypes.UUID,
      allowNull: true,
      defaultValue: null,
      field: "replaced_by_id"
    }
  },
  {
    sequelize,

    modelName: "RefreshToken",

    tableName: "refresh_tokens",

    timestamps: true,

    underscored: true,

    indexes: [
      {
        fields: ["session_id"],
        name: "refresh_tokens_session_id_idx"
      }
    ]
  }
);

module.exports = RefreshToken;
