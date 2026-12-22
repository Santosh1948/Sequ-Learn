const sessionTtlDays = Number(
    process.env.SESSION_TTL_DAYS || 30
);

if(!Number.isInteger(sessionTtlDays) || sessionTtlDays <= 0){
    throw new Error("SESSION_TTL_DAYS must be a positive integer");
}

const SESSION_TTL_MS = sessionTtlDays * 24 * 60 * 60 * 1000;

module.exports = {
    SESSION_TTL_MS
}