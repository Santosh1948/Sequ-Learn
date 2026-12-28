const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const RECORD_STATUS = require("../constants/record-status");

const Department = sequelize.define(
    "Department",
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

        branchId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: "branch_id"
        },

        name: {
            type: DataTypes.STRING(150),
            allowNull: false
        },

        code: {
            type: DataTypes.STRING(50),
            allowNull: false
        },

        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },

        status: {
            type: DataTypes.ENUM(...Object.values(RECORD_STATUS)),
            allowNull: false,
            defaultValue: RECORD_STATUS.ACTIVE
        }
    },
    {
        tableName: "departments",
        timestamps: true,
        underscored: true
    }
);

module.exports = Department;