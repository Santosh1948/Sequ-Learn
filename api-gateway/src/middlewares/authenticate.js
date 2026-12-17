const jwt = require("jsonwebtoken");
const env = require("../config/env");

const authenticate = (req, res, next) => {
    try{
        const authHeader = req.headers.authrization;

        if(!authHeader){
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            })
        }

        const [schema , token] = authHeader.split(" ");

        if(schema !== "Bearer" || !token){
            return res.status(401).json({
                success: false,
                message: "Invalid authorization header"
            })
        }

        const decoded = jwt.verify(
            token,
            env.JWT_ACCESS_AUDIENCE,
            {
                algorithims: ["HS256"],
                issuer: env.JWT_ACCESS_ISSUER,
                audience: env.JWT_ACCESS_AUDIENCE,
            }
        )

        if(decoded.tokenUse !== "access"){
            return res.status(400).json({
                success: false,
                message:"Invalid Token type"
            })
        };

        req.user = {
            id: decoded.sub
        }

        next();
    }catch(error){
        return res.status(401).json({
            message:"Invalid or expired access token"
        })
    }
}

module.exports= authenticate;