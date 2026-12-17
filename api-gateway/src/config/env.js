require("dotenv").config();

// const requriedVariables = [
//     "FRONTEND_URL",
//     // "AUTH_SERVICE_URL",
//     // "EMPLOYEE_SERVICE_URL",
//     // "ORGANZATION_SERVICE_URL"
// ];

// for (const variable of requriedVariables){
//     if(!process.env[variable]){
//         throw new Error(
//             `Missing enviroment variable: ${variable}`
//         )
//     }
// }

const PORT = Number(process.env.PORT);

if(!Number.isInteger(PORT) || PORT < 1 || PORT >  65535){
    throw new Error("Invalid PORT configuration");
}

const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS);

const RATE_LIMIT_MAX_REQUESTS = Number(
    process.env.RATE_LIMIT_MAX_REQUESTS || 100
);

if (!Number.isInteger(RATE_LIMIT_WINDOW_MS) || RATE_LIMIT_WINDOW_MS <= 0 ) {
    throw new Error("Invalid rate limit window");
}

if(!Number.isInteger(RATE_LIMIT_MAX_REQUESTS) || RATE_LIMIT_MAX_REQUESTS <= 0) {
    throw new Error("Invalid rate limit maximum");
}

// const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS)

// if(!Number.isInteger(REQUEST_TIMEOUT_MS) || REQUEST_TIMEOUT_MS <= 0){
//     throw new Error("Invalid REQUEST_TIMEOUT_MS");
// }


module.exports = {
    NODE_ENV:process.env.NODE_ENV,
    PORT:process.env.PORT,
    // FRONTEND_URL:process.env.FRONTEND_URL,
    // AUTH_SERVICE_URL:process.env.AUTH_SERVICE_URL,
    // EMPLOYEE_SERVICE_URL:process.env.EMPLOYEE_SERVICE_URL,
    // ORGANIZATION_SERVICE_URL:process.env.ORGANIZATION_SERVICE_URL,
    // REQUEST_TIMEOUT_MS
};