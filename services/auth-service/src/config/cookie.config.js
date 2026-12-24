const {
    REFRESH_TOKEN_TTL_MS
} = require("./refresh-token.config");

const isProduction = process.env.NODE_ENV === "production";

const sameSite = (
    process.env.REFRESH_COOKIE_SAME_SITE || "lax"
).toLowerCase();

const validSameSiteValues = [ "lax" , "strict" , "none"];

if(!validSameSiteValues.includes(sameSite)){
    throw new Error("Invalid REFRESH_COOKIE_SAME_SITE configuration");
}

const secure = isProduction || process.env.COOKIE_SECURE === "true";

if(sameSite === "none" && !secure){
    throw new Error("SameSite=None requires Secure=true");
};

const commonCookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path: "/api/v1/auth",
    ...(process.env.COOKIE_DOMAIN
        ? { domain: process.env.COOKIE_DOMAIN }
        : {})
};

const refreshCookieOptions = {
    ...commonCookieOptions,
    maxAge: REFRESH_TOKEN_TTL_MS
};

const clearRefreshCookieOptions = {
    ...commonCookieOptions
};

module.exports = {
    REFRESH_COOKIE_NAME: "performx_refresh",
    refreshCookieOptions,
    clearRefreshCookieOptions
};