"use strict";

const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        await queryInterface.addColumn(
            "sessions",
            "csrf_token_hash",
            {
                type: DataTypes.STRING(64),
                allowNull: true
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.removeColumn(
            "sessions",
            "csrf_token_hash"
        );
    }
};