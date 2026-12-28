const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");

const routes = require("./routes");
const errorHandler = require("./middlewares/error-handler.middleware");

const app = express();

app.use(helmet());

app.use(express.json({
    limit: "100kb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "100kb"
}));

if (process.env.NODE_ENV === "development") {
    app.use(morgan("dev"));
}

app.use("/api/v1", routes);

app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found."
    });
});

app.use(errorHandler);

module.exports = app;