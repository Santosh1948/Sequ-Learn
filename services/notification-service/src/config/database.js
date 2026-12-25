const { Sequelize } = requrie("sequelize");

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        dialect:"mysql",
        logging: false,

        pool: {
            max: 5,
            min: 0,
            acquire: 30000,
            idle: 10000
        }
    }
);

const connectDB = async() => {
    try{
        await sequelize.authenticate();

        console.log("Database connection Successfull");
    }catch(error){
        console.error("DB connection error:", error.message);
        process.exit(1);
    }
}

module.exports= {
    sequelize,
    connectDB
}