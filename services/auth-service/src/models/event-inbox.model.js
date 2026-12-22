
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const EventInbox = sequelize.define(
  "EventInbox",
  {
    // Primary key
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },

    // Unique event identifier from Employee Service
    eventId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      field: "event_id"
    },

    // Event name
    eventType: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "event_type"
    },

    // Event contract version
    eventVersion: {
      type: DataTypes.SMALLINT.UNSIGNED,
      allowNull: false,
      field: "event_version"
    },

    // SHA-256 hash of original event payload
    payloadHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      field: "payload_hash"
    },

    // Time when processing was successfully committed
    processedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "processed_at"
    }
  },
  {
    sequelize,

    modelName: "EventInbox",

    tableName: "event_inbox",

    timestamps: false,

    indexes: [
      {
        fields: ["event_type", "processed_at"],
        name: "event_inbox_type_processed_idx"
      }
    ]
  }
);

module.exports = EventInbox;
