const { Permission, Module } = require('../models');
const { auditLog } = require('../utils/logger');

/** GET /api/permissions */
exports.getAll = async (req, res) => {
    try {
        const permissions = await Permission.findAll({
            include: [{ model: Module, as: 'module' }],
            order: [['module_id', 'ASC'], ['action', 'ASC']]
        });
        res.json(permissions);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch permissions' });
    }
};

/** POST /api/permissions */
exports.create = async (req, res) => {
    try {
        const { name, action, module_id, description } = req.body;
        const perm = await Permission.create({ name, action, module_id, description });
        await auditLog({ userId: req.user.id, action: 'CREATE_PERMISSION', resource: 'permissions', resourceId: perm.id, req });
        res.status(201).json({ message: 'Permission created', permissionId: perm.id });
    } catch (err) {
        res.status(500).json({ message: 'Failed to create permission', error: err.message });
    }
};

/** PUT /api/permissions/:id */
exports.update = async (req, res) => {
    try {
        const perm = await Permission.findByPk(req.params.id);
        if (!perm) return res.status(404).json({ message: 'Permission not found' });
        await perm.update(req.body);
        await auditLog({ userId: req.user.id, action: 'UPDATE_PERMISSION', resource: 'permissions', resourceId: perm.id, req });
        res.json({ message: 'Permission updated' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update permission' });
    }
};

/** DELETE /api/permissions/:id */
exports.remove = async (req, res) => {
    try {
        const perm = await Permission.findByPk(req.params.id);
        if (!perm) return res.status(404).json({ message: 'Permission not found' });
        await perm.destroy();
        await auditLog({ userId: req.user.id, action: 'DELETE_PERMISSION', resource: 'permissions', resourceId: parseInt(req.params.id), req });
        res.json({ message: 'Permission deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete permission' });
    }
};

/** GET /api/modules */
exports.getModules = async (req, res) => {
    try {
        const modules = await Module.findAll();
        res.json(modules);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch modules' });
    }
};
