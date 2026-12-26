const crypto = require("node:crypto");

const {
    connectRabbitMQ,
    closeRabbitMQ
} = require("../src/config/rabbitmq");

const {
    publishEmailJob
} = require("../src/services/notification-publisher.service");

const testPublisher = async () => {
    try {
        await connectRabbitMQ();

        const notificationId = crypto.randomUUID();

        await publishEmailJob({
            notificationId
        });

        console.log("Test email job published successfully.");
        console.log("Notification ID:", notificationId);

    } catch (error) {
        console.error("Publishing failed:", error.message);
        process.exitCode = 1;

    } finally {
        await closeRabbitMQ().catch(() => {});
    }
};

testPublisher();