const { redisClient } = require("../config/redis");

const OTP_PURPOSE = require("../constants/otp-purpose");

const KEY_PREFIX = "performx:auth";

const buildOtpKeys = ({ userId, purpose }) => {
    if (
        typeof userId !== "string" ||
        !userId.trim() ||
        !Object.values(OTP_PURPOSE).includes(purpose)
    ) {
        throw new Error("Invalid OTP storage parameters.");
    }

    // All keys for one user share the same Redis Cluster hash slot.
    const userTag = `{${userId}}`;

    return {
        otpKey: `${KEY_PREFIX}:${userTag}:otp:v1:${purpose}`,

        cooldownKey:
            `${KEY_PREFIX}:${userTag}:otp-rate:v1:${purpose}:cooldown`,

        hourlyKey:
            `${KEY_PREFIX}:${userTag}:otp-rate:v1:${purpose}:hourly`
    };
};


// Atomic OTP issuance and rate limiting.
const ISSUE_OTP_SCRIPT = `
    if redis.call("EXISTS", KEYS[1]) == 1 then
        return 0
    end

    local currentCount =
        tonumber(redis.call("GET", KEYS[2]) or "0")

    local maxRequests = tonumber(ARGV[4])

    if currentCount >= maxRequests then
        return -1
    end

    -- Replace previous OTP and reset its attempts.
    redis.call(
        "HSET",
        KEYS[3],
        "otpHash", ARGV[1],
        "attempts", "0"
    )

    redis.call("EXPIRE", KEYS[3], tonumber(ARGV[2]))

    -- Set resend cooldown.
    redis.call(
        "SET",
        KEYS[1],
        "1",
        "EX",
        tonumber(ARGV[3])
    )

    -- Start or increment hourly request counter.
    if currentCount == 0 then
        redis.call(
            "SET",
            KEYS[2],
            "1",
            "EX",
            tonumber(ARGV[5])
        )
    else
        redis.call("INCR", KEYS[2])
    end

    return 1
`;


// Store a fresh OTP if cooldown and hourly limits permit it.
const issueOtpHash = async ({
    userId,
    purpose,
    otpHash,
    ttlSeconds,
    cooldownSeconds,
    maxRequests,
    hourlyWindowSeconds
}) => {
    if (!/^[a-f0-9]{64}$/i.test(otpHash)) {
        throw new Error("Invalid OTP hash.");
    }

    if (
        !Number.isInteger(ttlSeconds) ||
        ttlSeconds <= 0 ||
        !Number.isInteger(cooldownSeconds) ||
        cooldownSeconds <= 0 ||
        !Number.isInteger(maxRequests) ||
        maxRequests <= 0 ||
        !Number.isInteger(hourlyWindowSeconds) ||
        hourlyWindowSeconds <= 0
    ) {
        throw new Error("Invalid OTP rate-limit configuration.");
    }

    if (!redisClient.isReady) {
        throw new Error("Redis is not ready.");
    }

    const {
        otpKey,
        cooldownKey,
        hourlyKey
    } = buildOtpKeys({ userId, purpose });

    const result = await redisClient.eval(
        ISSUE_OTP_SCRIPT,
        {
            keys: [
                cooldownKey,
                hourlyKey,
                otpKey
            ],
            arguments: [
                otpHash,
                String(ttlSeconds),
                String(cooldownSeconds),
                String(maxRequests),
                String(hourlyWindowSeconds)
            ]
        }
    );

    if (Number(result) === 1) {
        return { issued: true };
    }

    if (Number(result) === 0) {
        return {
            issued: false,
            reason: "COOLDOWN_ACTIVE"
        };
    }

    return {
        issued: false,
        reason: "HOURLY_LIMIT_REACHED"
    };
};


// Read OTP record.
const getOtpRecord = async ({ userId, purpose }) => {
    if (!redisClient.isReady) {
        throw new Error("Redis is not ready.");
    }

    const { otpKey } = buildOtpKeys({ userId, purpose });

    const [record, ttlSeconds] = await Promise.all([
        redisClient.hGetAll(otpKey),
        redisClient.ttl(otpKey)
    ]);

    if (!record.otpHash || ttlSeconds === -2) {
        return null;
    }

    if (ttlSeconds === -1) {
        await redisClient.del(otpKey);
        throw new Error("OTP record has no expiration.");
    }

    return {
        otpHash: record.otpHash,
        attempts: Number(record.attempts || 0),
        ttlSeconds
    };
};


// Increment incorrect OTP attempts atomically.
const RECORD_FAILED_ATTEMPT_SCRIPT = `
    if redis.call("EXISTS", KEYS[1]) == 0 then
        return -1
    end

    local currentHash =
        redis.call("HGET", KEYS[1], "otpHash")

    if currentHash ~= ARGV[1] then
        return -2
    end

    local attempts =
        tonumber(redis.call("HGET", KEYS[1], "attempts") or "0")

    local maximum = tonumber(ARGV[2])

    if attempts >= maximum then
        redis.call("DEL", KEYS[1])
        return -3
    end

    local newAttempts =
        redis.call("HINCRBY", KEYS[1], "attempts", 1)

    if newAttempts >= maximum then
        redis.call("DEL", KEYS[1])
        return -3
    end

    return newAttempts
`;

const recordFailedOtpAttempt = async ({
    userId,
    purpose,
    expectedHash,
    maxAttempts
}) => {
    const { otpKey } = buildOtpKeys({ userId, purpose });

    const result = await redisClient.eval(
        RECORD_FAILED_ATTEMPT_SCRIPT,
        {
            keys: [otpKey],
            arguments: [
                expectedHash,
                String(maxAttempts)
            ]
        }
    );

    return Number(result);
};


// Atomically consume the exact OTP record that was verified.
const CONSUME_OTP_SCRIPT = `
    if redis.call("EXISTS", KEYS[1]) == 0 then
        return 0
    end

    local currentHash =
        redis.call("HGET", KEYS[1], "otpHash")

    if currentHash ~= ARGV[1] then
        return 0
    end

    redis.call("DEL", KEYS[1])

    return 1
`;

const consumeOtpIfHashMatches = async ({
    userId,
    purpose,
    expectedHash
}) => {
    const { otpKey } = buildOtpKeys({ userId, purpose });

    const result = await redisClient.eval(
        CONSUME_OTP_SCRIPT,
        {
            keys: [otpKey],
            arguments: [expectedHash]
        }
    );

    return Number(result) === 1;
};


// Remove OTP only if it is still the same record.
const DELETE_OTP_SCRIPT = `
    if redis.call("HGET", KEYS[1], "otpHash") == ARGV[1] then
        return redis.call("DEL", KEYS[1])
    end

    return 0
`;

const deleteOtpIfHashMatches = async ({
    userId,
    purpose,
    expectedHash
}) => {
    const { otpKey } = buildOtpKeys({ userId, purpose });

    return redisClient.eval(
        DELETE_OTP_SCRIPT,
        {
            keys: [otpKey],
            arguments: [expectedHash]
        }
    );
};


module.exports = {
    issueOtpHash,
    getOtpRecord,
    recordFailedOtpAttempt,
    consumeOtpIfHashMatches,
    deleteOtpIfHashMatches
};