const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  return sequelize.define(
    "OrganizationAuditLog",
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

      actorType: {
        type: DataTypes.ENUM("USER", "SYSTEM"),
        allowNull: false,
        field: "actor_type",
      },

      actorUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: "actor_user_id",
      },

      action: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      entityType: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: "entity_type",
      },

      entityId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: "entity_id",
      },

      beforeData: {
        type: DataTypes.JSON,
        allowNull: true,
        field: "before_data",
      },

      afterData: {
        type: DataTypes.JSON,
        allowNull: true,
        field: "after_data",
      },

      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
      },

      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: "created_at",
      },
    },
    {
      tableName: "organization_audit_logs",
      timestamps: false,
    }
  );
};