const { DataTypes } = require("sequelize");
const INVITATION_STATUS = require("../constants/invitation-status");

module.exports = (sequelize) => {
  return sequelize.define(
    "OrganizationInvitation",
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

      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      invitedUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "invited_user_id",
      },

      roleCode: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: "role_code",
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

      invitedByUserId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "invited_by_user_id",
      },

      tokenHash: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true,
        field: "token_hash",
      },

      status: {
        type: DataTypes.ENUM(...Object.values(INVITATION_STATUS)),
        allowNull: false,
        defaultValue: INVITATION_STATUS.PENDING,
      },

      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: "expires_at",
      },

      acceptedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "accepted_at",
      },

      acceptedByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "accepted_by_user_id",
      },

      revokedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "revoked_at",
      },

      resendCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "resend_count",
      },

      lastResentAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "last_resent_at",
      },
    },
    {
      tableName: "organization_invitations",
      timestamps: true,
      underscored: true,
    }
  );
};