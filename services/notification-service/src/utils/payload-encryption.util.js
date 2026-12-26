const crypto = require("node:crypto");

const getEncryptionKey = () => {
    const key = process.env.NOTIFICATION_ENCRYPTION_KEY;

    if (!key || !/^[a-f0-9]{64}$/i.test(key)) {
        throw new Error(
            "NOTIFICATION_ENCRYPTION_KEY must be 64 hexadecimal characters."
        );
    }

    return Buffer.from(key, "hex");
};

const encryptPayload = (payload) => {
    const key = getEncryptionKey();

    // GCM uses a unique 12-byte IV for each encryption.
    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
        "aes-256-gcm",
        key,
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(JSON.stringify(payload), "utf8"),
        cipher.final()
    ]);

    return {
        ciphertext: encrypted.toString("base64"),
        iv: iv.toString("hex"),
        authTag: cipher.getAuthTag().toString("hex")
    };
};

const decryptPayload = ({
    ciphertext,
    iv,
    authTag
}) => {
    const key = getEncryptionKey();

    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(iv, "hex")
    );

    decipher.setAuthTag(
        Buffer.from(authTag, "hex")
    );

    const decrypted = Buffer.concat([
        decipher.update(
            Buffer.from(ciphertext, "base64")
        ),
        decipher.final()
    ]);

    return JSON.parse(decrypted.toString("utf8"));
};

module.exports = {
    encryptPayload,
    decryptPayload
};