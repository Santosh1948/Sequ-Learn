const jwt = require("jsonwebtoken");

const generateAccessToken = (user , sessionId) => {
    const secret = process.env.JWT_ACCESS_SECRET;

    if(!secret){
        throw new Error("JWT_ACCESS_SECRET is not configured");
    }

    if(!sessionId){
        throw new Error("Session ID is required");
    }

    return jwt.sign(
        {
            sub: user.id,
            email:user.email,
            sid: sessionId
        },
        secret,
        {
            algorithm:"HS256",
            expiresIn:process.env.JWT_ACCESS_EXPIRES_IN,
            issuer:process.env.JWT_ISSUER,
            audience:process.env.JWT_AUDIENCE
        }
    )
};

const verifyAccessToken = (token) => {
    return jwt.verify(
        token,
        process.env.JWT_ACCESS_SECRET,
        {
            algorithms: ["HS256"],
            issuer:process.env.JWT_ISSUER,
            audience:process.env.JWT_AUDIENCE
        }
    )
};

module.exports = {
    generateAccessToken,
    verifyAccessToken
}