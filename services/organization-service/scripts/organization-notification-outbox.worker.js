const { sequelize } = require("../src/models");

const notificationOutboxWorker = require(
  "../src/workers/organization-notification-outbox.worker"
);

let workerPromise;
let shuttingDown = false;

const shutdown = async (signal) => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log(`Received ${signal}. Stopping notification worker.`);

  notificationOutboxWorker.stop();

  try {
    if (workerPromise) {
      await workerPromise;
    }

    await sequelize.close();

    console.log("Notification worker stopped successfully.");
    process.exitCode = 0;
  } catch (error) {
    console.error("Notification worker shutdown failed.", {
      message: error.message,
    });

    process.exitCode = 1;
  }
};

const start = async () => {
  try {
    await sequelize.authenticate();

    console.log(
      "Organization notification outbox worker connected to MySQL."
    );

    workerPromise = notificationOutboxWorker.start();

    await workerPromise;
  } catch (error) {
    console.error("Unable to start notification worker.", {
      message: error.message,
    });

    process.exitCode = 1;
  } finally {
    if (shuttingDown) {
      await sequelize.close();
    }
  }
};

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

start();
