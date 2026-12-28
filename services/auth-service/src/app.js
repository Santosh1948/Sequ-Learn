const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');


const routes = require('./routes');
const internalAuthRoutes = require('./routes/v1/internal-auth.routes');

const notFound = require('./middlewares/not-found.middleware');
const errorHandler = require('./middlewares/error.middleware');

const app = express();

app.use(helmet());

app.disable('x-powered-by');

app.use(express.json({
     limit: '10kb'
}));

app.use(express.urlencoded({
     extended: true
}));

app.use(cookieParser(process.env.COOKIE_SECRET));

app.use(session({
     name: "sessionId",

     secret: process.env.SESSION_SECRET,

     resave: false,

     saveUninitialized: false,

     cookie: {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
          maxAge: 1000 * 60 * 60 * 24 // 1 day
     }
}))

if (process.env.NODE_ENV === 'development') {
     app.use(morgan('dev'));
}

app.use(cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-CSRF-Token"
    ]
}));


app.use('/api', routes);

app.use('/internal/v1/auth', internalAuthRoutes);

app.use(notFound);

app.use(errorHandler);


module.exports = app;