/**
 * Seed script — creates a default admin user
 * Run: node src/scripts/seed.js
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, User, Role, Permission, Module } = require('../models');

async function seed() {
    await sequelize.authenticate();
    console.log('Connected to database');

    // Sync tables
    await sequelize.sync({ force: false });

    // Create modules if not exist
    const moduleData = [
        { name: 'HR', description: 'Human Resources' },
        { name: 'Finance', description: 'Finance and accounting' },
        { name: 'Sales', description: 'Sales and CRM' },
        { name: 'Admin', description: 'System administration' }
    ];
    for (const m of moduleData) {
        await Module.findOrCreate({ where: { name: m.name }, defaults: m });
    }

    // Create roles
    const roleData = [
        { name: 'Admin', description: 'Full system access', level: 3 },
        { name: 'Manager', description: 'Department management', level: 2 },
        { name: 'Employee', description: 'Basic access', level: 1 }
    ];
    for (const r of roleData) {
        await Role.findOrCreate({ where: { name: r.name }, defaults: r });
    }

    // Create permissions
    const modules = await Module.findAll();
    const modMap = Object.fromEntries(modules.map(m => [m.name, m.id]));
    const permData = [
        { name: 'hr:read', action: 'read', module_id: modMap['HR'] },
        { name: 'hr:write', action: 'write', module_id: modMap['HR'] },
        { name: 'hr:update', action: 'update', module_id: modMap['HR'] },
        { name: 'hr:delete', action: 'delete', module_id: modMap['HR'] },
        { name: 'finance:read', action: 'read', module_id: modMap['Finance'] },
        { name: 'finance:write', action: 'write', module_id: modMap['Finance'] },
        { name: 'finance:update', action: 'update', module_id: modMap['Finance'] },
        { name: 'finance:delete', action: 'delete', module_id: modMap['Finance'] },
        { name: 'sales:read', action: 'read', module_id: modMap['Sales'] },
        { name: 'sales:write', action: 'write', module_id: modMap['Sales'] },
        { name: 'sales:update', action: 'update', module_id: modMap['Sales'] },
        { name: 'sales:delete', action: 'delete', module_id: modMap['Sales'] },
        { name: 'admin:read', action: 'read', module_id: modMap['Admin'] },
        { name: 'admin:write', action: 'write', module_id: modMap['Admin'] },
        { name: 'admin:update', action: 'update', module_id: modMap['Admin'] },
        { name: 'admin:delete', action: 'delete', module_id: modMap['Admin'] },
    ];
    for (const p of permData) {
        await Permission.findOrCreate({ where: { name: p.name }, defaults: p });
    }

    // Assign permissions to roles
    const adminRole = await Role.findOne({ where: { name: 'Admin' } });
    const managerRole = await Role.findOne({ where: { name: 'Manager' } });
    const employeeRole = await Role.findOne({ where: { name: 'Employee' } });
    const allPerms = await Permission.findAll();

    await adminRole.setPermissions(allPerms);
    const managerPerms = allPerms.filter(p => !p.name.includes('delete') && !p.name.startsWith('admin'));
    await managerRole.setPermissions(managerPerms);
    const employeePerms = allPerms.filter(p => ['hr:read', 'sales:read'].includes(p.name));
    await employeeRole.setPermissions(employeePerms);

    // Create admin user
    const existing = await User.findOne({ where: { email: 'admin@demo.com' } });
    if (!existing) {
        const hash = await bcrypt.hash('Admin@123', 12);
        const admin = await User.create({
            username: 'admin',
            email: 'admin@demo.com',
            password_hash: hash,
            first_name: 'System',
            last_name: 'Admin',
            is_active: true
        });
        await admin.addRole(adminRole);
        console.log('✅ Admin user created: admin@demo.com / Admin@123');
    } else {
        console.log('ℹ️  Admin user already exists');
    }

    console.log('✅ Seed complete');
    process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
