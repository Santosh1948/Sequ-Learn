require("dotenv").config();

const NODE_ENV = process.env.NODE_ENV;

const PORT = Number(process.env.PORT);

const allowedEnviroment = [
    "devlopment",
    "test",
    "production"
];

if(!allowedEnviroment.includes(NODE_ENV)){
    throw new Error("Invalid NODE_ENV configuration");
}

if(!Number.isInteger(PORT) || PORT < 1 || PORT >  65535){
    throw new Error("Invalid PORT configuration");
} 


module.exports = Object.freeze({
    NODE_ENV,
    PORT,
})