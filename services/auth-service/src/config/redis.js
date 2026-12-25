const { createClient } = require("redis");

if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is not configured.");
}

const redisClient = createClient({
    url: process.env.REDIS_URL
});

redisClient.on("error", (error) => {
    console.error("Redis client error:", error.message);
});

redisClient.on("ready", () => {
    console.log("Redis connection ready.");
});

redisClient.on("reconnecting", () => {
    console.warn("Redis reconnecting...");
});

let connectPromise = null;

const connectRedis = async () => {
    if (redisClient.isReady) {
        return redisClient;
    }

    if (!connectPromise) {
        connectPromise = (async () => {
            if (!redisClient.isOpen) {
                await redisClient.connect();
            }

            await redisClient.ping();

            console.log("Redis connected successfully.");

            return redisClient;
        })().finally(() => {
            connectPromise = null;
        });
    }

    return connectPromise;
};

const closeRedis = async () => {
    if (redisClient.isOpen) {
        await redisClient.close();
        console.log("Redis connection closed.");
    }
};

module.exports = {
    redisClient,
    connectRedis,
    closeRedis
};