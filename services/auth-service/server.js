require("dotenv").config();

const app = require("./src/app");

const { connectDB }= require("./src/config/database");

const port = process.env.PORT;

const startServer = async() => {
    try {
        await connectDB();

        app.listen(port, () => {
            console.log(`Auth service is running on port ${port}`);
        });
    } catch (error) {
        console.error("Error starting the server:", error);
        process.exit(1);
    }
}

startServer();
