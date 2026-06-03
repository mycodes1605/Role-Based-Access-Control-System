const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Permission = sequelize.define('Permission', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), unique: true, allowNull: false },
    action: { type: DataTypes.ENUM('read', 'write', 'update', 'delete'), allowNull: false },
    module_id: { type: DataTypes.INTEGER, allowNull: false },
    description: { type: DataTypes.TEXT }
}, {
    tableName: 'permissions',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

module.exports = Permission;
