const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;

    console.error(err);

    res.status(statusCode).json({
        success: false,
        message:
            statusCode === 500
                ? 'Internal Server Error'
                : err.message,
            ...(process.env.NODE_ENV === 'development' && { 
                stack: err.stack 
            })  
    });
}

module.exports = errorHandler;