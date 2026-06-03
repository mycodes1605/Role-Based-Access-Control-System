const bcrypt = require('bcryptjs');
const csv = require('csv-parser');
const fs = require('fs');
const { User, Role, Permission, Log } = require('../models');
const { auditLog } = require('../utils/logger');
const { Op } = require('sequelize');

const userInclude = [{ model: Role, include: [{ model: Permission }] }];

/** GET /api/users */
exports.getAll = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '' } = req.query;
        const offset = (page - 1) * limit;

        const where = search ? {
            [Op.or]: [
                { username: { [Op.like]: `%${search}%` } },
                { email: { [Op.like]: `%${search}%` } },
                { first_name: { [Op.like]: `%${search}%` } },
                { last_name: { [Op.like]: `%${search}%` } }
            ]
        } : {};

        const { count, rows } = await User.findAndCountAll({
            where,
            include: [{ model: Role }],
            attributes: { exclude: ['password_hash', 'two_factor_secret'] },
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        res.json({ total: count, page: parseInt(page), pages: Math.ceil(count / limit), users: rows });
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch users', error: err.message });
    }
};

/** GET /api/users/:id */
exports.getById = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id, {
            include: userInclude,
            attributes: { exclude: ['password_hash', 'two_factor_secret'] }
        });
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch user' });
    }
};

/** POST /api/users */
exports.create = async (req, res) => {
    try {
        const { username, email, password, first_name, last_name, role_ids = [] } = req.body;

        const exists = await User.findOne({ where: { [Op.or]: [{ email }, { username }] } });
        if (exists) return res.status(409).json({ message: 'Username or email already exists' });

        const password_hash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS || 12));
        const user = await User.create({ username, email, password_hash, first_name, last_name });

        if (role_ids.length > 0) {
            const roles = await Role.findAll({ where: { id: role_ids } });
            await user.setRoles(roles);
        }

        await auditLog({ userId: req.user.id, action: 'CREATE_USER', resource: 'users', resourceId: user.id, req });
        res.status(201).json({ message: 'User created', userId: user.id });
    } catch (err) {
        res.status(500).json({ message: 'Failed to create user', error: err.message });
    }
};

/** PUT /api/users/:id */
exports.update = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const { first_name, last_name, email, is_active, role_ids } = req.body;
        const updates = {};
        if (first_name !== undefined) updates.first_name = first_name;
        if (last_name !== undefined) updates.last_name = last_name;
        if (email !== undefined) updates.email = email;
        if (is_active !== undefined) updates.is_active = is_active;

        await user.update(updates);

        if (role_ids !== undefined) {
            const roles = await Role.findAll({ where: { id: role_ids } });
            await user.setRoles(roles);
        }

        await auditLog({ userId: req.user.id, action: 'UPDATE_USER', resource: 'users', resourceId: user.id, req });
        res.json({ message: 'User updated successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update user', error: err.message });
    }
};

/** DELETE /api/users/:id */
exports.remove = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        if (user.id === req.user.id) return res.status(400).json({ message: 'Cannot delete your own account' });

        await user.destroy();
        await auditLog({ userId: req.user.id, action: 'DELETE_USER', resource: 'users', resourceId: parseInt(req.params.id), req });
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete user', error: err.message });
    }
};

/** POST /api/users/:id/unlock */
exports.unlock = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        await user.update({ failed_login_attempts: 0, locked_until: null });
        await auditLog({ userId: req.user.id, action: 'UNLOCK_USER', resource: 'users', resourceId: user.id, req });
        res.json({ message: 'User unlocked successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to unlock user' });
    }
};

/** POST /api/users/bulk-upload */
exports.bulkUpload = async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'CSV file required' });

    const results = [];
    const errors = [];

    fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (row) => results.push(row))
        .on('end', async () => {
            fs.unlinkSync(req.file.path); // cleanup temp file
            let created = 0;

            for (const row of results) {
                try {
                    const { username, email, password, first_name, last_name } = row;
                    if (!username || !email || !password) { errors.push({ row, error: 'Missing required fields' }); continue; }

                    const exists = await User.findOne({ where: { [Op.or]: [{ email }, { username }] } });
                    if (exists) { errors.push({ row, error: 'Already exists' }); continue; }

                    const password_hash = await bcrypt.hash(password, 10);
                    const user = await User.create({ username, email, password_hash, first_name, last_name });
                    const empRole = await Role.findOne({ where: { name: 'Employee' } });
                    if (empRole) await user.addRole(empRole);
                    created++;
                } catch (e) {
                    errors.push({ row, error: e.message });
                }
            }

            await auditLog({ userId: req.user.id, action: 'BULK_UPLOAD_USERS', details: { created, errors: errors.length }, req });
            res.json({ message: `Bulk upload complete`, created, errors });
        });
};
