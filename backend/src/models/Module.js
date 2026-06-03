const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Module = sequelize.define('Module', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(50), unique: true, allowNull: false },
    description: { type: DataTypes.TEXT }
}, {
    tableName: 'modules',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

module.exports = Module;
