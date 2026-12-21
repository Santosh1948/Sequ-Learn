require('dotenv').config();

const config = {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    host: process.env.DB_HOST,

    port: process.env.DB_PORT,

    dialect: 'mysql',

    logging: false,

    seederStorage: "sequelize",

    seederStorageTableName: "SequelizeData"
}

module.exports = {
    development: config,

    test: {
        ...config,
        database: `${process.env.DB_NAME}_test`,
    },

    production: {
        ...config,
        logging: false,
    },

}