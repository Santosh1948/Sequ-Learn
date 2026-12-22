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

if(
    !Number.isInteger(refreshTokenTtlDays) || refreshTokenTtlDays <= 0
){
    throw new Error("REFRES_TOKEN_TTL_DAYS must be a positive integer");
}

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
    maxAge: refreshTokenTtlDays * 24 * 60 * 60 * 1000
};

const clearRefreshCookieOptions = {
    ...commonCookieOptions
};

module.exports = {
    REFRESH_COOKIE_NAME: "performx_refresh",
    refreshCookieOptions,
    clearRefreshCookieOptions
};