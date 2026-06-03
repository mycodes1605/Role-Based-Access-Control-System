# RBAC Enterprise Web Application

Full-stack Role-Based Access Control system built with React.js + Node.js/Express + MySQL.

## Project Structure

```
rbac-enterprise/
├── backend/
│   ├── src/
│   │   ├── config/         # Database config
│   │   ├── controllers/    # Route handlers (MVC)
│   │   ├── middleware/     # Auth, rate limiting, validation
│   │   ├── models/         # Sequelize ORM models
│   │   ├── routes/         # Express routers
│   │   ├── scripts/        # Seed script
│   │   ├── utils/          # Audit logger
│   │   └── server.js       # Entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios instance with interceptors
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # Auth context (React Context API)
│   │   ├── pages/          # Page components
│   │   └── App.js
│   └── package.json
└── database/
    └── schema.sql          # Full MySQL schema with seed data
```

## Prerequisites

- Node.js 18+
- MySQL 8+
- npm or yarn

## Setup

### 1. Database

```bash
mysql -u root -p < database/schema.sql
```

Or run the seed script after setup (see step 3).

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your DB credentials and JWT secrets
```

### 3. Seed the database

```bash
cd backend
node src/scripts/seed.js
```

This creates the default admin user: `admin@demo.com` / `Admin@123`

### 4. Start backend

```bash
cd backend
npm run dev      # development (nodemon)
# or
npm start        # production
```

Backend runs on http://localhost:5000

### 5. Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs on http://localhost:3000

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/register | Public | Register user |
| POST | /api/auth/login | Public | Login |
| POST | /api/auth/refresh | Public | Refresh token |
| GET | /api/auth/me | JWT | Current user |
| POST | /api/auth/logout | JWT | Logout |
| POST | /api/auth/2fa/setup | JWT | Setup 2FA |
| POST | /api/auth/2fa/verify | JWT | Enable 2FA |
| GET | /api/users | Admin/Manager | List users |
| POST | /api/users | Admin | Create user |
| PUT | /api/users/:id | Admin | Update user |
| DELETE | /api/users/:id | Admin | Delete user |
| POST | /api/users/:id/unlock | Admin | Unlock account |
| POST | /api/users/bulk-upload | Admin | CSV bulk upload |
| GET | /api/roles | JWT | List roles |
| POST | /api/roles | Admin | Create role |
| PUT | /api/roles/:id | Admin | Update role + permissions |
| DELETE | /api/roles/:id | Admin | Delete role |
| GET | /api/permissions | JWT | List permissions |
| POST | /api/permissions | Admin | Create permission |
| DELETE | /api/permissions/:id | Admin | Delete permission |
| GET | /api/logs | Admin | Audit logs |
| GET | /api/logs/stats | Admin | Dashboard stats |

## CSV Bulk Upload Format

```csv
username,email,password,first_name,last_name
jdoe,john@example.com,Pass@123,John,Doe
jsmith,jane@example.com,Pass@123,Jane,Smith
```

## Security Features

- JWT access + refresh tokens
- bcrypt password hashing (12 rounds)
- Account lockout after 5 failed attempts (30 min)
- Rate limiting on auth endpoints
- Helmet.js security headers
- CORS configured for frontend origin
- Role-based route protection
- Optional TOTP-based 2FA

## Default Roles & Permissions

| Role | Level | Permissions |
|------|-------|-------------|
| Admin | 3 | All permissions |
| Manager | 2 | HR/Finance/Sales read+write+update |
| Employee | 1 | HR read, Sales read |
