
"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("event_inbox", {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },

      event_id: {
        type: Sequelize.UUID,
        allowNull: false
      },

      event_type: {
        type: Sequelize.STRING(100),
        allowNull: false
      },

      event_version: {
        type: Sequelize.SMALLINT.UNSIGNED,
        allowNull: false
      },

      payload_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },

      processed_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // One event ID must be processed only once.
    await queryInterface.addIndex(
      "event_inbox",
      ["event_id"],
      {
        unique: true,
        name: "event_inbox_event_id_unique"
      }
    );

    // Useful for processing history and operational monitoring.
    await queryInterface.addIndex(
      "event_inbox",
      ["event_type", "processed_at"],
      {
        name: "event_inbox_type_processed_idx"
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("event_inbox");
  }
};
