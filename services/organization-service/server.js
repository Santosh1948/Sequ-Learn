require("dotenv").config();

const app = require("./src/app");
const  sequelize = require("./src/config/database");

const PORT = Number(process.env.PORT) || 4003;

let server;
let isShuttingDown = false;

const startServer = async () => {
    try {
        await sequelize.authenticate();

        console.log(
            "Organization MySQL connected successfully."
        );

        server = app.listen(PORT, () => {
            console.log(
                `Organization Service running on port ${PORT}`
            );
        });

    } catch (error) {
        console.error(
            "Organization Service startup failed:",
            error.message
        );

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

        await sequelize.close();

        console.log("Organization Service shutdown complete.");

        process.exit(0);

    } catch (error) {
        console.error("Shutdown failed:", error.message);
        process.exit(1);
    }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

startServer();