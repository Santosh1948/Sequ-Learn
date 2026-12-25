require("dotenv").config();

const app = require("./src/app");

const { connectDB, closeDB } = require("./src/config/database");

const { connectRedis, closeRedis } = require("./src/config/redis");

const port = Number(process.env.PORT);

let server;
let isShuttingDown = false;

const startServer = async() => {
    try {
        await connectDB();

        await connectRedis();
        server = app.listen(port, () => {
            console.log(`Auth service is running on port ${port}`);
        });
    } catch (error) {
        console.error("Error starting the server:", error);
        process.exit(1);
    }
}

const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log(`${signal} received. Shutting down...`);

    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((error) => (error ? reject(error) : resolve()));
                server.closeIdleConnections?.();
            });
        }

        await closeRedis();
        await closeDB();

        console.log("Auth Service shutdown complete.");
        process.exit(0);
    } catch (error) {
        console.error("Shutdown failed:", error.message);
        process.exit(1);
    }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

startServer();
