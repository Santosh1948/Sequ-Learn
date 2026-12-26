const {
    getPublisherChannel,
    EXCHANGE,
    ROUTING_KEY
} = require("../config/rabbitmq");

const publishEmailJob = async ({ notificationId }) => {
    const channel = getPublisherChannel();

    const message = Buffer.from(
        JSON.stringify({ notificationId })
    );

    return new Promise((resolve, reject) => {
        channel.publish(
            EXCHANGE,
            ROUTING_KEY,
            message,
            {
                persistent: true,
                contentType: "application/json",
                messageId: notificationId,
                timestamp: Date.now()
            },
            (error) => {
                if (error) {
                    return reject(error);
                }

                resolve({
                    published: true,
                    notificationId
                });
            }
        );
    });
};

module.exports = {
    publishEmailJob
};
