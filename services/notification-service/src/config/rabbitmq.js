const amqp = require("amqplib");

const RABBITMQ_URL = process.env.RABBITMQ_URL;

const EXCHANGE = "performx.notifications";
const EMAIL_QUEUE = "performx.notifications.email";
const ROUTING_KEY = "notification.email";

const DEAD_LETTER_EXCHANGE = "performx.notifications.dlx";
const DEAD_LETTER_QUEUE = "performx.notifications.email.dlq";
const DEAD_LETTER_ROUTING_KEY = "notification.email.dead";

let connection;
let publisherChannel;
let consumerChannel;

const connectRabbitMQ = async () => {
    if (connection) {
        return;
    }

    if (!RABBITMQ_URL) {
        throw new Error("RABBITMQ_URL is not configured.");
    }

    connection = await amqp.connect(RABBITMQ_URL);

    connection.on("error", (error) => {
        console.error("RabbitMQ connection error:", error.message);
    });

    connection.on("close", () => {
        console.log("RabbitMQ connection closed.");

        connection = null;
        publisherChannel = null;
        consumerChannel = null;
    });

    // Publisher channel supports publisher confirms.
    publisherChannel = await connection.createConfirmChannel();

    // Consumer channel handles acknowledgements.
    consumerChannel = await connection.createChannel();

    // Main exchange.
    await consumerChannel.assertExchange(
        EXCHANGE,
        "direct",
        { durable: true }
    );

    // Dead-letter exchange.
    await consumerChannel.assertExchange(
        DEAD_LETTER_EXCHANGE,
        "direct",
        { durable: true }
    );

    // Dead-letter queue.
    await consumerChannel.assertQueue(
        DEAD_LETTER_QUEUE,
        { durable: true }
    );

    await consumerChannel.bindQueue(
        DEAD_LETTER_QUEUE,
        DEAD_LETTER_EXCHANGE,
        DEAD_LETTER_ROUTING_KEY
    );

    // Main email queue.
    await consumerChannel.assertQueue(
        EMAIL_QUEUE,
        {
            durable: true,
            arguments: {
                "x-dead-letter-exchange": DEAD_LETTER_EXCHANGE,
                "x-dead-letter-routing-key": DEAD_LETTER_ROUTING_KEY
            }
        }
    );

    await consumerChannel.bindQueue(
        EMAIL_QUEUE,
        EXCHANGE,
        ROUTING_KEY
    );

    console.log("RabbitMQ connected successfully.");
    console.log("Notification email queue ready.");
};

const getPublisherChannel = () => {
    if (!publisherChannel) {
        throw new Error("RabbitMQ publisher is not ready.");
    }

    return publisherChannel;
};

const getConsumerChannel = () => {
    if (!consumerChannel) {
        throw new Error("RabbitMQ consumer is not ready.");
    }

    return consumerChannel;
};

const closeRabbitMQ = async () => {
    try {
        if (publisherChannel) {
            await publisherChannel.close();
        }

        if (consumerChannel) {
            await consumerChannel.close();
        }

        if (connection) {
            await connection.close();
        }

    } finally {
        publisherChannel = null;
        consumerChannel = null;
        connection = null;
    }
};

module.exports = {
    EXCHANGE,
    EMAIL_QUEUE,
    ROUTING_KEY,
    connectRabbitMQ,
    getPublisherChannel,
    getConsumerChannel,
    closeRabbitMQ
};