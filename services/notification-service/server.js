require("dotenv").config();

const app = require("./src/app");

const { sequelize } = require("./src/config/database");

const {
    connectRabbitMQ,
    closeRabbitMQ
} = require("./src/config/rabbitmq");

const PORT = Number(process.env.PORT);

let server;
let isShuttingDown = false;

const startServer = async () => {
    try {
        // Connect MySQL.
        await sequelize.authenticate();

        console.log("Notification MySQL connected successfully.");

        // Connect RabbitMQ.
        await connectRabbitMQ();

        console.log("Notification RabbitMQ connected successfully.");

        // Start HTTP server.
        server = app.listen(PORT, () => {
            console.log(
                `Notification Service running on port ${PORT}`
            );
        });

    } catch (error) {
        console.error(
            "Notification Service startup failed:",
            error.message
        );

        await closeRabbitMQ().catch(() => {});
        await sequelize.close().catch(() => {});

        process.exit(1);
    }
};

const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log(`${signal} received. Shutting down...`);

    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) return reject(error);

                    resolve();
                });
            });
        }

        await closeRabbitMQ();
        await sequelize.close();

        console.log(
            "Notification Service shutdown complete."
        );

        process.exit(0);

    } catch (error) {
        console.error("Shutdown failed:", error.message);

        process.exit(1);
    }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

startServer();