const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authenticator } = require('otplib');
const qrcode = require('qrcode');
const { User, Role } = require('../models');
const { auditLog } = require('../utils/logger');

const LOCK_TIME = parseInt(process.env.LOCK_TIME_MINUTES || 30) * 60 * 1000;
const MAX_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS || 5);

/** Generate JWT tokens */
const generateTokens = (user) => {
    const payload = { id: user.id, email: user.email };
    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' });
    return { accessToken, refreshToken };
};

/** POST /api/auth/register */
exports.register = async (req, res) => {
    try {
        const { username, email, password, first_name, last_name } = req.body;

        const existing = await User.findOne({ where: { email } });
        if (existing) return res.status(409).json({ message: 'Email already registered' });

        const password_hash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS || 12));
        const user = await User.create({ username, email, password_hash, first_name, last_name });

        // Assign default Employee role
        const employeeRole = await Role.findOne({ where: { name: 'Employee' } });
        if (employeeRole) await user.addRole(employeeRole);

        await auditLog({ userId: user.id, action: 'REGISTER', resource: 'users', resourceId: user.id, req });
        res.status(201).json({ message: 'User registered successfully', userId: user.id });
    } catch (err) {
        res.status(500).json({ message: 'Registration failed', error: err.message });
    }
};

/** POST /api/auth/login */
exports.login = async (req, res) => {
    try {
        const { email, password, totp_code } = req.body;

        const user = await User.findOne({
            where: { email },
            include: [{ model: Role }]
        });

        if (!user) {
            await auditLog({ action: 'LOGIN_FAILED', details: { email }, req, status: 'failure' });
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check account lock
        if (user.locked_until && new Date() < new Date(user.locked_until)) {
            const remaining = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
            return res.status(423).json({ message: `Account locked. Try again in ${remaining} minutes.` });
        }

        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            const attempts = user.failed_login_attempts + 1;
            const updates = { failed_login_attempts: attempts };
            if (attempts >= MAX_ATTEMPTS) {
                updates.locked_until = new Date(Date.now() + LOCK_TIME);
            }
            await user.update(updates);
            await auditLog({ userId: user.id, action: 'LOGIN_FAILED', req, status: 'failure' });
            return res.status(401).json({ message: 'Invalid credentials', attemptsLeft: MAX_ATTEMPTS - attempts });
        }

        // 2FA check
        if (user.two_factor_enabled) {
            if (!totp_code) return res.status(200).json({ requires2FA: true });
            const valid2FA = authenticator.verify({ token: totp_code, secret: user.two_factor_secret });
            if (!valid2FA) return res.status(401).json({ message: 'Invalid 2FA code' });
        }

        // Reset failed attempts on success
        await user.update({ failed_login_attempts: 0, locked_until: null });

        const { accessToken, refreshToken } = generateTokens(user);
        await auditLog({ userId: user.id, action: 'LOGIN', req });

        res.json({
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name,
                roles: user.Roles?.map(r => ({ id: r.id, name: r.name, level: r.level }))
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Login failed', error: err.message });
    }
};

/** POST /api/auth/refresh */
exports.refresh = async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) return res.status(400).json({ message: 'Refresh token required' });

        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const user = await User.findByPk(decoded.id);
        if (!user || !user.is_active) return res.status(401).json({ message: 'Invalid refresh token' });

        const { accessToken, refreshToken: newRefresh } = generateTokens(user);
        res.json({ accessToken, refreshToken: newRefresh });
    } catch (err) {
        res.status(401).json({ message: 'Invalid or expired refresh token' });
    }
};

/** GET /api/auth/me */
exports.me = async (req, res) => {
    const user = req.user;
    const roles = user.Roles || [];
    const permissions = [...new Set(roles.flatMap(r => r.Permissions?.map(p => p.name) || []))];
    res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        roles: roles.map(r => ({ id: r.id, name: r.name, level: r.level })),
        permissions
    });
};

/** POST /api/auth/2fa/setup */
exports.setup2FA = async (req, res) => {
    try {
        const secret = authenticator.generateSecret();
        const otpauth = authenticator.keyuri(req.user.email, 'RBAC Enterprise', secret);
        const qrCode = await qrcode.toDataURL(otpauth);
        await req.user.update({ two_factor_secret: secret });
        res.json({ secret, qrCode });
    } catch (err) {
        res.status(500).json({ message: 'Failed to setup 2FA' });
    }
};

/** POST /api/auth/2fa/verify */
exports.verify2FA = async (req, res) => {
    try {
        const { token } = req.body;
        const valid = authenticator.verify({ token, secret: req.user.two_factor_secret });
        if (!valid) return res.status(400).json({ message: 'Invalid token' });
        await req.user.update({ two_factor_enabled: true });
        await auditLog({ userId: req.user.id, action: '2FA_ENABLED', req });
        res.json({ message: '2FA enabled successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to verify 2FA' });
    }
};

/** POST /api/auth/logout */
exports.logout = async (req, res) => {
    await auditLog({ userId: req.user.id, action: 'LOGOUT', req });
    res.json({ message: 'Logged out successfully' });
};
