const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const ORGANIZATION_STATUS = require("../constants/organization-status");

const Organization = sequelize.define(
    "Organization",
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
            allowNull: false
        },

        name: {
            type: DataTypes.STRING(150),
            allowNull: false
        },

        slug: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        },

        legalName: {
            type: DataTypes.STRING(200),
            allowNull: true,
            field: "legal_name"
        },

        industry: {
            type: DataTypes.STRING(100),
            allowNull: true
        },

        website: {
            type: DataTypes.STRING(255),
            allowNull: true
        },

        contactEmail: {
            type: DataTypes.STRING(254),
            allowNull: true,
            field: "contact_email"
        },

        status: {
            type: DataTypes.ENUM(
                ...Object.values(ORGANIZATION_STATUS)
            ),
            allowNull: false,
            defaultValue: ORGANIZATION_STATUS.PENDING_SETUP
        },

        createdByUserId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: "created_by_user_id"
        }
    },
    {
        tableName: "organizations",
        timestamps: true,
        underscored: true
    }
);

module.exports = Organization;