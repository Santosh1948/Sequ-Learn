const express = require('express');

const routes = require('./routes');

const notFoundMiddleware = require('./middlewares/not-found');
const errorHandlerMiddleware = require('./middlewares/error-handler');

const app = express();

app.disable('x-powered-by');

app.use(express.json());

app.use(express.urlencoded({
     extended: true
    }));


