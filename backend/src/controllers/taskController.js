const { Task, User, Role } = require('../models');
const { auditLog } = require('../utils/logger');
const { Op } = require('sequelize');

const taskIncludes = [
    { model: User, as: 'assignee', attributes: ['id', 'username', 'first_name', 'last_name'] },
    { model: User, as: 'assigner', attributes: ['id', 'username', 'first_name', 'last_name'] },
    { model: Role, as: 'role', attributes: ['id', 'name'] }
];

/**
 * GET /api/tasks
 * Admin/Manager: all tasks (with optional filters)
 * Employee: only tasks assigned to them
 */
exports.getAll = async (req, res) => {
    try {
        const { status, priority, role_id, page = 1, limit = 20 } = req.query;
        const userRoles = req.user.Roles?.map(r => r.name) || [];
        const isAdmin = userRoles.includes('Admin');
        const isManager = userRoles.includes('Manager');

        const where = {};

        // Employees can only see their own tasks
        if (!isAdmin && !isManager) {
            where.assigned_to = req.user.id;
        }

        if (status) where.status = status;
        if (priority) where.priority = priority;
        if (role_id) where.role_id = role_id;

        const offset = (parseInt(page) - 1) * parseInt(limit);
        const { count, rows } = await Task.findAndCountAll({
            where,
            include: taskIncludes,
            order: [['created_at', 'DESC']],
            limit: parseInt(limit),
            offset
        });

        res.json({ tasks: rows, total: count, page: parseInt(page), pages: Math.ceil(count / limit) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to fetch tasks' });
    }
};

/**
 * GET /api/tasks/:id
 */
exports.getById = async (req, res) => {
    try {
        const task = await Task.findByPk(req.params.id, { include: taskIncludes });
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const userRoles = req.user.Roles?.map(r => r.name) || [];
        const isAdmin = userRoles.includes('Admin');
        const isManager = userRoles.includes('Manager');
        if (!isAdmin && !isManager && task.assigned_to !== req.user.id) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(task);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch task' });
    }
};

/**
 * POST /api/tasks
 * Admin & Manager can create and assign tasks
 */
exports.create = async (req, res) => {
    try {
        const { title, description, assigned_to, role_id, priority, status, due_date } = req.body;
        if (!title) return res.status(400).json({ message: 'Title is required' });

        const task = await Task.create({
            title,
            description,
            assigned_to: assigned_to || null,
            assigned_by: req.user.id,
            role_id: role_id || null,
            priority: priority || 'medium',
            status: status || 'pending',
            due_date: due_date || null
        });

        const created = await Task.findByPk(task.id, { include: taskIncludes });

        await auditLog({ userId: req.user.id, action: 'CREATE_TASK', resource: 'tasks', resourceId: task.id, req });
        res.status(201).json(created);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to create task' });
    }
};

/**
 * PUT /api/tasks/:id
 * Admin/Manager: can update everything
 * Employee: can only update status of their own task
 */
exports.update = async (req, res) => {
    try {
        const task = await Task.findByPk(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const userRoles = req.user.Roles?.map(r => r.name) || [];
        const isAdmin = userRoles.includes('Admin');
        const isManager = userRoles.includes('Manager');

        if (!isAdmin && !isManager) {
            // Employee can only update status on their own tasks
            if (task.assigned_to !== req.user.id) {
                return res.status(403).json({ message: 'Access denied' });
            }
            const { status } = req.body;
            if (!status) return res.status(400).json({ message: 'Employees can only update task status' });
            await task.update({ status });
        } else {
            const { title, description, assigned_to, role_id, priority, status, due_date } = req.body;
            await task.update({
                ...(title && { title }),
                ...(description !== undefined && { description }),
                ...(assigned_to !== undefined && { assigned_to }),
                ...(role_id !== undefined && { role_id }),
                ...(priority && { priority }),
                ...(status && { status }),
                ...(due_date !== undefined && { due_date })
            });
        }

        const updated = await Task.findByPk(task.id, { include: taskIncludes });
        await auditLog({ userId: req.user.id, action: 'UPDATE_TASK', resource: 'tasks', resourceId: task.id, req });
        res.json(updated);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to update task' });
    }
};

/**
 * DELETE /api/tasks/:id — Admin only
 */
exports.remove = async (req, res) => {
    try {
        const task = await Task.findByPk(req.params.id);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        await task.destroy();
        await auditLog({ userId: req.user.id, action: 'DELETE_TASK', resource: 'tasks', resourceId: parseInt(req.params.id), req });
        res.json({ message: 'Task deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete task' });
    }
};

/**
 * GET /api/tasks/stats — Admin/Manager summary
 */
exports.getStats = async (req, res) => {
    try {
        const [total, pending, in_progress, completed, urgent] = await Promise.all([
            Task.count(),
            Task.count({ where: { status: 'pending' } }),
            Task.count({ where: { status: 'in_progress' } }),
            Task.count({ where: { status: 'completed' } }),
            Task.count({ where: { priority: 'urgent' } })
        ]);
        res.json({ total, pending, in_progress, completed, urgent });
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch stats' });
    }
};
