"use strict";

const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        await queryInterface.createTable("departments", {
            id: {
                type: DataTypes.UUID,
                primaryKey: true,
                allowNull: false
            },

            organization_id: {
                type: DataTypes.UUID,
                allowNull: false,
                references: {
                    model: "organizations",
                    key: "id"
                },
                onUpdate: "CASCADE",
                onDelete: "RESTRICT"
            },

            branch_id: {
                type: DataTypes.UUID,
                allowNull: true,
                references: {
                    model: "branches",
                    key: "id"
                },
                onUpdate: "CASCADE",
                onDelete: "RESTRICT"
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
                type: DataTypes.ENUM("ACTIVE", "INACTIVE"),
                allowNull: false,
                defaultValue: "ACTIVE"
            },

            created_at: {
                type: DataTypes.DATE,
                allowNull: false
            },

            updated_at: {
                type: DataTypes.DATE,
                allowNull: false
            }
        });

        await queryInterface.addIndex(
            "departments",
            ["organization_id", "code"],
            {
                unique: true,
                name: "uq_departments_organization_code"
            }
        );

        await queryInterface.addIndex(
            "departments",
            ["branch_id"],
            {
                name: "idx_departments_branch"
            }
        );

        await queryInterface.addIndex(
            "departments",
            ["organization_id", "status"],
            {
                name: "idx_departments_organization_status"
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable("departments");
    }
};