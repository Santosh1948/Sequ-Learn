const refreshTokenTtlDays = Number(
    process.env.REFRESH_TOKEN_TTL_DAYS || 7
);

if (
    !Number.isInteger(refreshTokenTtlDays) ||
    refreshTokenTtlDays <= 0
) {
    throw new Error(
        "REFRESH_TOKEN_TTL_DAYS must be a positive integer"
    );
}

const REFRESH_TOKEN_TTL_MS =
    refreshTokenTtlDays * 24 * 60 * 60 * 1000;

module.exports = {
    REFRESH_TOKEN_TTL_MS
};