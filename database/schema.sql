-- ============================================
-- RBAC Enterprise Application - Database Schema
-- ============================================

CREATE DATABASE IF NOT EXISTS rbac_enterprise;
USE rbac_enterprise;

-- Users table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    failed_login_attempts INT DEFAULT 0,
    locked_until DATETIME NULL,
    two_factor_secret VARCHAR(100) NULL,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Roles table (hierarchical: level determines hierarchy)
CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    level INT DEFAULT 0,  -- Higher = more authority (Admin=3, Manager=2, Employee=1)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Modules table (HR, Finance, Sales, etc.)
CREATE TABLE modules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Permissions table
CREATE TABLE permissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,  -- e.g., "hr:read", "finance:write"
    action ENUM('read', 'write', 'update', 'delete') NOT NULL,
    module_id INT NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
);

-- User_Roles junction table (multi-role support)
CREATE TABLE user_roles (
    user_id INT NOT NULL,
    role_id INT NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    assigned_by INT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Role_Permissions junction table (dynamic permission assignment)
CREATE TABLE role_permissions (
    role_id INT NOT NULL,
    permission_id INT NOT NULL,
    granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    granted_by INT NULL,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
    FOREIGN KEY (granted_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Audit logs table
CREATE TABLE logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,       -- e.g., "LOGIN", "CREATE_USER"
    resource VARCHAR(100) NULL,          -- e.g., "users", "roles"
    resource_id INT NULL,
    details JSON NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    status ENUM('success', 'failure', 'warning') DEFAULT 'success',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- Seed Data
-- ============================================

-- Insert modules
INSERT INTO modules (name, description) VALUES
('HR', 'Human Resources module'),
('Finance', 'Finance and accounting module'),
('Sales', 'Sales and CRM module'),
('Admin', 'System administration module');

-- Insert roles
INSERT INTO roles (name, description, level) VALUES
('Admin', 'Full system access', 3),
('Manager', 'Department management access', 2),
('Employee', 'Basic employee access', 1);

-- Insert permissions
INSERT INTO permissions (name, action, module_id, description) VALUES
-- HR permissions
('hr:read', 'read', 1, 'View HR records'),
('hr:write', 'write', 1, 'Create HR records'),
('hr:update', 'update', 1, 'Update HR records'),
('hr:delete', 'delete', 1, 'Delete HR records'),
-- Finance permissions
('finance:read', 'read', 2, 'View financial records'),
('finance:write', 'write', 2, 'Create financial records'),
('finance:update', 'update', 2, 'Update financial records'),
('finance:delete', 'delete', 2, 'Delete financial records'),
-- Sales permissions
('sales:read', 'read', 3, 'View sales records'),
('sales:write', 'write', 3, 'Create sales records'),
('sales:update', 'update', 3, 'Update sales records'),
('sales:delete', 'delete', 3, 'Delete sales records'),
-- Admin permissions
('admin:read', 'read', 4, 'View admin panel'),
('admin:write', 'write', 4, 'Create admin resources'),
('admin:update', 'update', 4, 'Update admin resources'),
('admin:delete', 'delete', 4, 'Delete admin resources');

-- Assign all permissions to Admin role
INSERT INTO role_permissions (role_id, permission_id)
SELECT 1, id FROM permissions;

-- Assign read/write/update to Manager for HR, Finance, Sales
INSERT INTO role_permissions (role_id, permission_id)
SELECT 2, id FROM permissions WHERE name IN (
    'hr:read','hr:write','hr:update',
    'finance:read','finance:write','finance:update',
    'sales:read','sales:write','sales:update'
);

-- Assign read-only to Employee for HR, Sales
INSERT INTO role_permissions (role_id, permission_id)
SELECT 3, id FROM permissions WHERE name IN ('hr:read','sales:read');
