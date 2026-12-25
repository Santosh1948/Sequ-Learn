require("dotenv").config();

const assert = require("node:assert/strict");

const {
    connectRedis,
    closeRedis
} = require("../src/config/redis");

const OTP_PURPOSE = require("../src/constants/otp-purpose");

const {
    generateOtp,
    hashOtp
} = require("../src/utils/otp.util");

const {
    issueOtpHash,
    getOtpRecord,
    deleteOtpIfHashMatches
} = require("../src/services/otp-storage.service");

const runId = Date.now();
const testUserId = `local-redis-integration-test-${runId}`;
const deleteTestUserId = `local-redis-integration-test-delete-${runId}`;

const wait = (milliseconds) =>
    new Promise(resolve => setTimeout(resolve, milliseconds));

const runTest = async () => {
    try {
        await connectRedis();

        console.log("Redis connection test passed.");

        // 1. Generate a temporary OTP.
        const otp = generateOtp();

        assert.match(otp, /^\d{8}$/);

        // 2. Hash OTP.
        const otpHash = hashOtp({
            userId: testUserId,
            purpose: OTP_PURPOSE.PASSWORD_RESET,
            otp
        });

        // 3. Store hash with 5-second expiry.
        const issueResult = await issueOtpHash({
            userId: testUserId,
            purpose: OTP_PURPOSE.PASSWORD_RESET,
            otpHash,
            ttlSeconds: 5,
            cooldownSeconds: 5,
            maxRequests: 5,
            hourlyWindowSeconds: 3600
        });

        assert.equal(issueResult.issued, true);

        // 4. Retrieve record.
        const record = await getOtpRecord({
            userId: testUserId,
            purpose: OTP_PURPOSE.PASSWORD_RESET
        });

        assert.ok(record);
        assert.equal(record.otpHash, otpHash);
        assert.equal(record.attempts, 0);
        assert.ok(record.ttlSeconds > 0);

        console.log("OTP storage and retrieval test passed.");

        // 5. Wait for Redis expiry.
        await wait(6000);

        const expiredRecord = await getOtpRecord({
            userId: testUserId,
            purpose: OTP_PURPOSE.PASSWORD_RESET
        });

        assert.equal(expiredRecord, null);

        console.log("OTP automatic expiry test passed.");

        // 6. Test manual deletion.
        const anotherOtp = generateOtp();
        const anotherOtpHash = hashOtp({
            userId: deleteTestUserId,
            purpose: OTP_PURPOSE.PASSWORD_RESET,
            otp: anotherOtp
        });

        const anotherIssueResult = await issueOtpHash({
            userId: deleteTestUserId,
            purpose: OTP_PURPOSE.PASSWORD_RESET,
            otpHash: anotherOtpHash,
            ttlSeconds: 60,
            cooldownSeconds: 60,
            maxRequests: 5,
            hourlyWindowSeconds: 3600
        });

        assert.equal(anotherIssueResult.issued, true);

        await deleteOtpIfHashMatches({
            userId: deleteTestUserId,
            purpose: OTP_PURPOSE.PASSWORD_RESET,
            expectedHash: anotherOtpHash
        });

        const deletedRecord = await getOtpRecord({
            userId: deleteTestUserId,
            purpose: OTP_PURPOSE.PASSWORD_RESET
        });

        assert.equal(deletedRecord, null);

        console.log("OTP deletion test passed.");
        console.log("All Redis OTP tests passed.");

    } catch (error) {
        console.error("Redis OTP test failed:", error.message);
        process.exitCode = 1;

    } finally {
        await closeRedis().catch(() => {});
    }
};

runTest();