const app = require("./src/app");

const env = require("./src/config/env");

const server = app.listen(env.PORT , () => {

    console.log(`API Gateway running on port ${env.PORT}`);

    console.log(`Enviroment : ${env.NODE_ENV}`);
})

server.on("error", (error) => {
    if(error.code === "EADDRINUSE"){
        console.error(
            `Port ${env.PORT} is already in use`
        )
    }else{
        console.log("Server error:",error);
    }

    process.exit(1);
})