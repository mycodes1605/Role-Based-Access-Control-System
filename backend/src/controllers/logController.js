const { Log, User } = require('../models');
const { Op } = require('sequelize');

/** GET /api/logs */
exports.getAll = async (req, res) => {
    try {
        const { page = 1, limit = 20, user_id, action, status, from, to } = req.query;
        const offset = (page - 1) * limit;

        const where = {};
        if (user_id) where.user_id = user_id;
        if (action) where.action = { [Op.like]: `%${action}%` };
        if (status) where.status = status;
        if (from || to) {
            where.created_at = {};
            if (from) where.created_at[Op.gte] = new Date(from);
            if (to) where.created_at[Op.lte] = new Date(to);
        }

        const { count, rows } = await Log.findAndCountAll({
            where,
            include: [{ model: User, as: 'user', attributes: ['id', 'username', 'email'] }],
            order: [['created_at', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        res.json({ total: count, page: parseInt(page), pages: Math.ceil(count / limit), logs: rows });
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch logs', error: err.message });
    }
};

/** GET /api/logs/stats - for dashboard charts */
exports.getStats = async (req, res) => {
    try {
        const sequelize = require('../config/database');

        // Login activity last 7 days
        const loginActivity = await sequelize.query(`
            SELECT DATE(created_at) as date, COUNT(*) as count
            FROM logs
            WHERE action = 'LOGIN' AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `, { type: sequelize.QueryTypes.SELECT });

        // Action breakdown
        const actionBreakdown = await sequelize.query(`
            SELECT action, COUNT(*) as count
            FROM logs
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
            GROUP BY action
            ORDER BY count DESC
            LIMIT 10
        `, { type: sequelize.QueryTypes.SELECT });

        // Total counts
        const [totals] = await sequelize.query(`
            SELECT
                (SELECT COUNT(*) FROM users) as total_users,
                (SELECT COUNT(*) FROM users WHERE is_active = 1) as active_users,
                (SELECT COUNT(*) FROM roles) as total_roles,
                (SELECT COUNT(*) FROM logs WHERE DATE(created_at) = CURDATE()) as today_actions
        `, { type: sequelize.QueryTypes.SELECT });

        res.json({ loginActivity, actionBreakdown, totals });
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch stats', error: err.message });
    }
};
