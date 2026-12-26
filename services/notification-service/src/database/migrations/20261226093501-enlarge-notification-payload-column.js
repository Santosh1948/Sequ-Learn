"use strict";

const { DataTypes } = require("sequelize");

module.exports = {
    async up(queryInterface) {
        await queryInterface.changeColumn(
            "notifications",
            "payload_ciphertext",
            {
                type: DataTypes.TEXT("long"),
                allowNull: false
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.changeColumn(
            "notifications",
            "payload_ciphertext",
            {
                type: DataTypes.TEXT,
                allowNull: false
            }
        );
    }
};