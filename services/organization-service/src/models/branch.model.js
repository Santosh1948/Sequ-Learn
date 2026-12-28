const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const RECORD_STATUS = require("../constants/record-status");

const Branch = sequelize.define(
    "Branch",
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
            allowNull: false
        },

        organizationId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: "organization_id"
        },

        name: {
            type: DataTypes.STRING(150),
            allowNull: false
        },

        code: {
            type: DataTypes.STRING(50),
            allowNull: false
        },

        isHeadOffice: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: "is_head_office"
        },

        addressLine1: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: "address_line1"
        },

        addressLine2: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: "address_line2"
        },

        city: {
            type: DataTypes.STRING(100),
            allowNull: true
        },

        state: {
            type: DataTypes.STRING(100),
            allowNull: true
        },

        country: {
            type: DataTypes.STRING(100),
            allowNull: true
        },

        postalCode: {
            type: DataTypes.STRING(20),
            allowNull: true,
            field: "postal_code"
        },

        status: {
            type: DataTypes.ENUM(...Object.values(RECORD_STATUS)),
            allowNull: false,
            defaultValue: RECORD_STATUS.ACTIVE
        }
    },
    {
        tableName: "branches",
        timestamps: true,
        underscored: true
    }
);

module.exports = Branch;