const requestLogger = (req, res, next) => {

    // Record request start time
    const startTime = process.hrtime.bigint();

    let logged = false;

    const writeLog = (event) => {

        // Prevent duplicate logs
        if (logged) return;

        logged = true;

        // Calculate request duration
        const endTime = process.hrtime.bigint();

        const durationMs = Number(
            endTime - startTime
        ) / 1_000_000;

        const logData = {
            level: res.statusCode >= 500 ? "error" : "info",

            message: event === "aborted"
                ? "HTTP request aborted"
                : "HTTP request completed",

            requestId: req.requestId,

            method: req.method,

            // Avoid logging query parameters because
            // they may contain sensitive information.
            path: req.path,

            statusCode: res.statusCode,

            durationMs: Number(durationMs.toFixed(2))
        };

        // Print structured JSON logs
        const output = JSON.stringify(logData);

        if (res.statusCode >= 500) {
            console.error(output);
        } else {
            console.log(output);
        }
    };

    // Log when response is completed
    res.on("finish", () => {
        writeLog("completed");
    });

    // Log when client disconnects before completion
    res.on("close", () => {
        if (!res.writableFinished) {
            writeLog("aborted");
        }
    });

    next();
};

module.exports = requestLogger;