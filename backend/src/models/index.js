const sequelize = require('../config/database');
const User = require('./User');
const Role = require('./Role');
const Permission = require('./Permission');
const Module = require('./Module');
const Log = require('./Log');
const Task = require('./Task');

// User <-> Role (many-to-many)
User.belongsToMany(Role, {
    through: 'user_roles',
    foreignKey: 'user_id',
    otherKey: 'role_id',
    timestamps: false
});
Role.belongsToMany(User, {
    through: 'user_roles',
    foreignKey: 'role_id',
    otherKey: 'user_id',
    timestamps: false
});

// Role <-> Permission (many-to-many)
Role.belongsToMany(Permission, {
    through: 'role_permissions',
    foreignKey: 'role_id',
    otherKey: 'permission_id',
    timestamps: false
});
Permission.belongsToMany(Role, {
    through: 'role_permissions',
    foreignKey: 'permission_id',
    otherKey: 'role_id',
    timestamps: false
});

// Permission -> Module
Permission.belongsTo(Module, { foreignKey: 'module_id', as: 'module' });
Module.hasMany(Permission, { foreignKey: 'module_id' });

// Log -> User
Log.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(Log, { foreignKey: 'user_id' });

// Task associations
Task.belongsTo(User, { foreignKey: 'assigned_to', as: 'assignee' });
Task.belongsTo(User, { foreignKey: 'assigned_by', as: 'assigner' });
Task.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });
User.hasMany(Task, { foreignKey: 'assigned_to' });

module.exports = { sequelize, User, Role, Permission, Module, Log, Task };
