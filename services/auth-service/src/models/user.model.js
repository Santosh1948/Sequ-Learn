const {DataTypes} = require('sequelize');
const {sequelize} = require('../config/database');
const ACCOUNT_STATUS = require('../constants/account-status');

const User = sequelize.define('User', {
    id:{
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
    },

    firstName: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: 'first_name',
    },

    lastName: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: 'last_name',
    },

    email: {
        type: DataTypes.STRING(254),
        allowNull: false,
        unique: true,
        field: 'email',
    },

    passwordHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'password_hash',
    },

    accountStatus: {
        type: DataTypes.ENUM(...Object.values(ACCOUNT_STATUS)),
        defaultValue: ACCOUNT_STATUS.PENDING_ACTIVATION,
        allowNull: false,
        field: 'account_status',
    },

    emailVerifiedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
        field: 'email_verified_at',
    },
},
{
    sequelize,

    modelName: 'User',

    tableName: 'users',

    timestamps: true,

    underscored: true,
}
);

module.exports = User;