"use strict";

const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        await queryInterface.createTable("organizations", {
            id: {
                type: DataTypes.UUID,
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

            legal_name: {
                type: DataTypes.STRING(200),
                allowNull: true
            },

            industry: {
                type: DataTypes.STRING(100),
                allowNull: true
            },

            website: {
                type: DataTypes.STRING(255),
                allowNull: true
            },

            contact_email: {
                type: DataTypes.STRING(254),
                allowNull: true
            },

            status: {
                type: DataTypes.ENUM(
                    "PENDING_SETUP",
                    "ACTIVE",
                    "SUSPENDED",
                    "DEACTIVATED"
                ),
                allowNull: false,
                defaultValue: "PENDING_SETUP"
            },

            created_by_user_id: {
                type: DataTypes.UUID,
                allowNull: false
                // External Auth Service user UUID.
                // Intentionally no cross-service foreign key.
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
            "organizations",
            ["status"],
            {
                name: "idx_organizations_status"
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable("organizations");
    }
};