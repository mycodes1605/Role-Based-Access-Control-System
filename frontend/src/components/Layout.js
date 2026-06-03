import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AnimatedBackground from './AnimatedBackground';

const navItems = [
  { to: '/dashboard',   label: 'Dashboard',   icon: '⬡', roles: [] },
  { to: '/tasks',       label: 'Tasks',        icon: '◈', roles: [] },
  { to: '/users',       label: 'Users',        icon: '◉', roles: ['Admin', 'Manager'] },
  { to: '/roles',       label: 'Roles',        icon: '◆', roles: ['Admin'] },
  { to: '/permissions', label: 'Permissions',  icon: '◇', roles: ['Admin'] },
  { to: '/logs',        label: 'Audit Logs',   icon: '◎', roles: ['Admin'] },
];

const roleGradients = {
  Admin:    'from-rose-500 to-pink-600',
  Manager:  'from-amber-500 to-orange-500',
  Employee: 'from-emerald-500 to-teal-600',
};

export default function Layout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleNav = navItems.filter(i => i.roles.length === 0 || hasRole(...i.roles));
  const primaryRole = user?.roles?.[0]?.name || 'User';
  const initials = (user?.first_name?.[0] || user?.username?.[0] || '?').toUpperCase();

  return (
    <>
      {/* ── Animated 3-D background ── */}
      <AnimatedBackground />

      {/* ── App shell on top ── */}
      <div className="app-shell">

        {/* Sidebar */}
        <aside
          className="sidebar-glass"
          style={{ width: sidebarOpen ? '240px' : '64px' }}
        >
          {/* Logo */}
          <div className="flex items-center justify-between px-4 py-5"
               style={{ borderBottom: '1px solid rgba(15,23,42,0.08)' }}>
            {sidebarOpen && (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600
                                flex items-center justify-center shadow-lg shadow-violet-500/40">
                  <span className="text-white text-xs font-black">R</span>
                </div>
                <div>
                  <p className="text-slate-800 text-sm font-bold leading-tight">RBAC</p>
                  <p className="text-[10px] font-medium leading-tight text-slate-500">Enterprise</p>
                </div>
              </div>
            )}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="w-7 h-7 rounded-lg flex items-center justify-center transition-all text-xs"
              style={{ color: 'rgba(148,163,184,0.6)' }}
              onMouseOver={e => { e.currentTarget.style.background = 'rgba(15,23,42,0.06)'; e.currentTarget.style.color = '#334155'; }}
              onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(100,116,139,0.8)'; }}
            >
              {sidebarOpen ? '◀' : '▶'}
            </button>
          </div>

          {/* Nav links */}
          <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
            {visibleNav.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                title={!sidebarOpen ? item.label : undefined}
                className={({ isActive }) =>
                  `nav-item ${isActive ? 'nav-item-active' : 'nav-item-inactive'}`
                }
              >
                <span className="text-base shrink-0 w-5 text-center">{item.icon}</span>
                {sidebarOpen && <span>{item.label}</span>}
              </NavLink>
            ))}
          </nav>

          {/* User footer */}
          <div className="px-2 pb-4 pt-3" style={{ borderTop: '1px solid rgba(15,23,42,0.08)' }}>
            <NavLink
              to="/profile"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all nav-item-inactive"
            >
              <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${roleGradients[primaryRole] || 'from-slate-500 to-slate-600'}
                              flex items-center justify-center text-white text-sm font-bold shadow-md shrink-0`}>
                {initials}
              </div>
              {sidebarOpen && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate leading-tight">
                    {user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user?.username}
                  </p>
                  <p className="text-[10px] truncate leading-tight" style={{ color: 'rgba(148,163,184,0.5)' }}>{primaryRole}</p>
                </div>
              )}
            </NavLink>

            <button
              onClick={handleLogout}
              title={!sidebarOpen ? 'Logout' : undefined}
              className="w-full mt-1 flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all text-sm"
              style={{ color: 'rgba(148,163,184,0.5)' }}
              onMouseOver={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = '#f87171'; }}
              onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(148,163,184,0.5)'; }}
            >
              <span className="text-base w-5 text-center shrink-0">⏻</span>
              {sidebarOpen && <span>Logout</span>}
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="main-glass">
          <div className="p-6 max-w-7xl mx-auto fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </>
  );
}
