"use strict";

const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        await queryInterface.createTable("branches", {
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

            name: {
                type: DataTypes.STRING(150),
                allowNull: false
            },

            code: {
                type: DataTypes.STRING(50),
                allowNull: false
            },

            is_head_office: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false
            },

            address_line1: {
                type: DataTypes.STRING(255),
                allowNull: true
            },

            address_line2: {
                type: DataTypes.STRING(255),
                allowNull: true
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

            postal_code: {
                type: DataTypes.STRING(20),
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
            "branches",
            ["organization_id", "code"],
            {
                unique: true,
                name: "uq_branches_organization_code"
            }
        );

        await queryInterface.addIndex(
            "branches",
            ["organization_id", "status"],
            {
                name: "idx_branches_organization_status"
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable("branches");
    }
};