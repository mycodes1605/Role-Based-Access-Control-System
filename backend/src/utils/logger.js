const { Log } = require('../models');

/**
 * Creates an audit log entry in the database
 */
const auditLog = async ({ userId, action, resource, resourceId, details, req, status = 'success' }) => {
    try {
        await Log.create({
            user_id: userId || null,
            action,
            resource: resource || null,
            resource_id: resourceId || null,
            details: details || null,
            ip_address: req ? (req.ip || req.connection?.remoteAddress) : null,
            user_agent: req ? req.headers['user-agent'] : null,
            status
        });
    } catch (err) {
        console.error('Audit log error:', err.message);
    }
};

module.exports = { auditLog };
