const crypto = require("crypto");

const getEncryptionKey = () => {
  const key = process.env.ORGANIZATION_NOTIFICATION_ENCRYPTION_KEY;

  if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
    throw new Error(
      "Organization notification encryption key is invalid."
    );
  }

  return Buffer.from(key, "hex");
};

const encryptPayload = (payload) => {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid notification payload.");
  }

  const key = getEncryptionKey();

  // GCM requires a unique, unpredictable IV for each encryption.
  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv(
    "aes-256-gcm",
    key,
    iv
  );

  const plaintext = Buffer.from(
    JSON.stringify(payload),
    "utf8"
  );

  const ciphertext = Buffer.concat([
    cipher.update(plaintext),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return {
    payloadCiphertext: ciphertext.toString("hex"),
    payloadIv: iv.toString("hex"),
    payloadAuthTag: authTag.toString("hex"),
  };
};

const decryptPayload = ({
  payloadCiphertext,
  payloadIv,
  payloadAuthTag,
}) => {
  try {
    const key = getEncryptionKey();

    if (
      !/^[a-fA-F0-9]+$/.test(payloadCiphertext) ||
      !/^[a-fA-F0-9]{24}$/.test(payloadIv) ||
      !/^[a-fA-F0-9]{32}$/.test(payloadAuthTag)
    ) {
      throw new Error("Invalid encrypted payload format.");
    }

    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(payloadIv, "hex")
    );

    decipher.setAuthTag(
      Buffer.from(payloadAuthTag, "hex")
    );

    const plaintext = Buffer.concat([
      decipher.update(
        Buffer.from(payloadCiphertext, "hex")
      ),
      decipher.final(),
    ]);

    return JSON.parse(plaintext.toString("utf8"));
  } catch {
    // Never expose encryption internals or payload contents.
    throw new Error(
      "Notification payload decryption failed."
    );
  }
};

module.exports = {
  encryptPayload,
  decryptPayload,
};
