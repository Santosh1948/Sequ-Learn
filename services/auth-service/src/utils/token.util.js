const crypto = require("node:crypto");

const generateSecureToken = (bytes = 32) => {
    return crypto.randomBytes(bytes).toString("hex");
}

const hashToken = (token) => {
    return crypto.createHash('sha256').update(token, "utf8").digest('hex');
}

module.exports = {
    generateSecureToken,
    hashToken
}