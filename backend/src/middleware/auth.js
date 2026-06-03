const jwt = require('jsonwebtoken');
const { User, Role, Permission } = require('../models');

/**
 * Verifies JWT token and attaches user to request
 */
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'No token provided' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findByPk(decoded.id, {
            include: [{
                model: Role,
                include: [{ model: Permission }]
            }]
        });

        if (!user || !user.is_active) {
            return res.status(401).json({ message: 'User not found or inactive' });
        }

        // Check if account is locked
        if (user.locked_until && new Date() < new Date(user.locked_until)) {
            return res.status(423).json({ message: 'Account is temporarily locked' });
        }

        req.user = user;
        next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Token expired' });
        }
        return res.status(401).json({ message: 'Invalid token' });
    }
};

/**
 * Checks if user has a specific role (by name)
 */
const requireRole = (...roleNames) => (req, res, next) => {
    const userRoles = req.user.Roles?.map(r => r.name) || [];
    const hasRole = roleNames.some(r => userRoles.includes(r));
    if (!hasRole) {
        return res.status(403).json({ message: 'Insufficient role privileges' });
    }
    next();
};

/**
 * Checks if user has a specific permission (e.g., "hr:read")
 */
const requirePermission = (permissionName) => (req, res, next) => {
    const roles = req.user.Roles || [];
    const allPermissions = roles.flatMap(r => r.Permissions?.map(p => p.name) || []);
    if (!allPermissions.includes(permissionName)) {
        return res.status(403).json({ message: `Missing permission: ${permissionName}` });
    }
    next();
};

/**
 * Checks minimum role level (hierarchical check)
 */
const requireLevel = (minLevel) => (req, res, next) => {
    const roles = req.user.Roles || [];
    const maxLevel = Math.max(...roles.map(r => r.level), 0);
    if (maxLevel < minLevel) {
        return res.status(403).json({ message: 'Insufficient privilege level' });
    }
    next();
};

module.exports = { authenticate, requireRole, requirePermission, requireLevel };
