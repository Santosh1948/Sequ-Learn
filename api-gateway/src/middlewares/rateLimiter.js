const { rateLimit } = require("express-rate-limit");

const createLimiter = (windowMs , limit , message) => {
    return rateLimit({
        windowMs,
        limit,

        standardHeaders: "draft-8",
        legacyHeaders: false,

        handler: (req, res) => {
            return res.status(429).json({
                success: false,
                message,
                requestId: req.requestId
            })
        }
    })
}

//General API protection 
const generalApiLimiter = createLimiter(
    60*100,
    100,
    "Too many API request"
);


module.exports= {
    generalApiLimiter,
}