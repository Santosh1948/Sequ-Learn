const errorHandler = (err, req, res, next) => {
    console.error("Auth Service Error:", err);

    if(res.headersSent){
        return next(err);
    }

    return res.staus(500).json({
        success: false,
        message: "Internal Server Error",
    })
}

module.exports = errorHandler;