const crypto = require("node:crypto");

const OTP_DIGITS = 8;

const generateOtp = () => {
    return crypto
        .randomInt(0, 10 ** OTP_DIGITS)
        .toString()
        .padStart(OTP_DIGITS, "0");
};

const hashOtp = ({
    userId,
    purpose,
    otp
}) => {
    if (!userId || !purpose || !otp) {
        throw new Error("OTP hash inputs are required.");
    }

    if (
        typeof process.env.OTP_HASH_SECRET !== "string" ||
        Buffer.byteLength(process.env.OTP_HASH_SECRET) < 32
    ) {
        throw new Error("Invalid OTP_HASH_SECRET.");
    }

    return crypto
        .createHmac("sha256", process.env.OTP_HASH_SECRET)
        .update(`${purpose}:${userId}:${otp}`, "utf8")
        .digest("hex");
};

const verifyOtpHash = ({
    userId,
    purpose,
    otp,
    storedHash
}) => {
    if (
        typeof storedHash !== "string" ||
        !/^[a-f0-9]{64}$/i.test(storedHash)
    ) {
        return false;
    }

    const computedHash = hashOtp({
        userId,
        purpose,
        otp
    });

    return crypto.timingSafeEqual(
        Buffer.from(computedHash, "hex"),
        Buffer.from(storedHash, "hex")
    );
};

module.exports = {
    generateOtp,
    hashOtp,
    verifyOtpHash
};