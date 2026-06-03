const { Role, Permission, User } = require('../models');
const { auditLog } = require('../utils/logger');

/** GET /api/roles */
exports.getAll = async (req, res) => {
    try {
        const roles = await Role.findAll({
            include: [{ model: Permission, include: ['module'] }],
            order: [['level', 'DESC']]
        });
        res.json(roles);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch roles' });
    }
};

/** GET /api/roles/:id */
exports.getById = async (req, res) => {
    try {
        const role = await Role.findByPk(req.params.id, {
            include: [{ model: Permission, include: ['module'] }]
        });
        if (!role) return res.status(404).json({ message: 'Role not found' });
        res.json(role);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch role' });
    }
};

/** POST /api/roles */
exports.create = async (req, res) => {
    try {
        const { name, description, level, permission_ids = [] } = req.body;
        const role = await Role.create({ name, description, level });

        if (permission_ids.length > 0) {
            const perms = await Permission.findAll({ where: { id: permission_ids } });
            await role.setPermissions(perms);
        }

        await auditLog({ userId: req.user.id, action: 'CREATE_ROLE', resource: 'roles', resourceId: role.id, req });
        res.status(201).json({ message: 'Role created', roleId: role.id });
    } catch (err) {
        res.status(500).json({ message: 'Failed to create role', error: err.message });
    }
};

/** PUT /api/roles/:id */
exports.update = async (req, res) => {
    try {
        const role = await Role.findByPk(req.params.id);
        if (!role) return res.status(404).json({ message: 'Role not found' });

        const { name, description, level, permission_ids } = req.body;
        await role.update({ name, description, level });

        if (permission_ids !== undefined) {
            const perms = await Permission.findAll({ where: { id: permission_ids } });
            await role.setPermissions(perms);
        }

        await auditLog({ userId: req.user.id, action: 'UPDATE_ROLE', resource: 'roles', resourceId: role.id, req });
        res.json({ message: 'Role updated successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update role', error: err.message });
    }
};

/** DELETE /api/roles/:id */
exports.remove = async (req, res) => {
    try {
        const role = await Role.findByPk(req.params.id);
        if (!role) return res.status(404).json({ message: 'Role not found' });

        const protectedRoles = ['Admin', 'Manager', 'Employee'];
        if (protectedRoles.includes(role.name)) {
            return res.status(400).json({ message: 'Cannot delete system roles' });
        }

        await role.destroy();
        await auditLog({ userId: req.user.id, action: 'DELETE_ROLE', resource: 'roles', resourceId: parseInt(req.params.id), req });
        res.json({ message: 'Role deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete role', error: err.message });
    }
};
