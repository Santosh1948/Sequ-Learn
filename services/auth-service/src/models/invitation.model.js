
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const INVITATION_STATUS = require(
  "../constants/invitation-status"
);

const INVITATION_TYPE = require(
  "../constants/invitation-type"
);

const Invitation = sequelize.define(
  "Invitation",
  {
    // Primary Key
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    // Invited User Reference
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id"
    },

    // External Organization Service Reference
    organizationId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "organization_id"
    },

    // External Employee Service Reference
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "employee_id"
    },

    // Invitation Purpose
    invitationType: {
      type: DataTypes.ENUM(
        ...Object.values(INVITATION_TYPE)
      ),
      allowNull: false,
      field: "invitation_type"
    },

    // User who initiated the invitation
    invitedByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "invited_by_user_id"
    },

    // SHA-256 hash of the raw invitation token
    tokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      field: "token_hash"
    },

    // Invitation Lifecycle
    status: {
      type: DataTypes.ENUM(
        ...Object.values(INVITATION_STATUS)
      ),
      allowNull: false,
      defaultValue: INVITATION_STATUS.PENDING
    },

    // Invitation Expiration
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "expires_at"
    },

    // Acceptance Timestamp
    acceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
      field: "accepted_at"
    },

    // Revocation Timestamp
    revokedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
      field: "revoked_at"
    }
  },
  {
    sequelize,

    modelName: "Invitation",

    tableName: "invitations",

    timestamps: true,

    underscored: true,

    indexes: [
      {
        fields: ["user_id"],
        name: "invitations_user_id_idx"
      },
      {
        fields: ["organization_id", "employee_id"],
        name: "invitations_org_employee_idx"
      },
      {
        fields: ["status", "expires_at"],
        name: "invitations_status_expires_idx"
      }
    ]
  }
);

module.exports = Invitation;
