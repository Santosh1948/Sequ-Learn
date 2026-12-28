const { DataTypes } = require("sequelize");
const MEMBERSHIP_STATUS = require("../constants/membership-status");

module.exports = (sequelize) => {
  return sequelize.define(
    "OrganizationMembership",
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

      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "user_id",
      },

      status: {
        type: DataTypes.ENUM(...Object.values(MEMBERSHIP_STATUS)),
        allowNull: false,
        defaultValue: MEMBERSHIP_STATUS.ACTIVE,
      },

      joinedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: "joined_at",
      },

      removedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "removed_at",
      },
      revokedByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "revoked_by_user_id",
      },
    },
    {
      tableName: "organization_memberships",
      timestamps: true,
      underscored: true,
    }
  );
};