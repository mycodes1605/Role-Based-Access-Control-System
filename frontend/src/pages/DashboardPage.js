import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const COLORS = ['#8b5cf6', '#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

const moduleConfig = {
  hr:      { label: 'HR Module',      sub: 'Human Resources',     icon: '👤', grad: 'from-blue-500 to-cyan-500',    perms: ['hr:read','hr:write','hr:update','hr:delete'] },
  finance: { label: 'Finance Module', sub: 'Financial Records',   icon: '💰', grad: 'from-emerald-500 to-teal-500', perms: ['finance:read','finance:write','finance:update','finance:delete'] },
  sales:   { label: 'Sales Module',   sub: 'Sales & CRM',         icon: '📈', grad: 'from-amber-500 to-orange-500', perms: ['sales:read','sales:write','sales:update','sales:delete'] },
  tasks:   { label: 'Tasks Module',   sub: 'Work Management',     icon: '✅', grad: 'from-violet-500 to-purple-600', perms: ['tasks:read','tasks:write','tasks:update','tasks:delete'] },
};

const actionBadgeColor = { read: 'badge-blue', write: 'badge-green', update: 'badge-yellow', delete: 'badge-red' };

function StatCard({ label, value, icon, gradient }) {
  return (
    <div className="card group hover:shadow-md hover:shadow-slate-200/80 transition-all duration-200">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-xl shadow-lg shrink-0`}>
          {icon}
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold text-slate-900 mt-0.5">{value ?? <span className="text-slate-300">—</span>}</p>
        </div>
      </div>
    </div>
  );
}

function ModuleCard({ modKey, permissions }) {
  const cfg = moduleConfig[modKey];
  if (!cfg || !permissions?.includes(`${modKey}:read`)) return null;
  const activePerms = cfg.perms.filter(p => permissions.includes(p));

  return (
    <div className="card group hover:shadow-md transition-all duration-200 overflow-hidden relative">
      <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${cfg.grad} rounded-l-2xl`} />
      <div className="pl-3">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cfg.grad} flex items-center justify-center text-lg shadow-md`}>
            {cfg.icon}
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm">{cfg.label}</h3>
            <p className="text-xs text-slate-400">{cfg.sub}</p>
          </div>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {activePerms.map(p => {
            const action = p.split(':')[1];
            return (
              <span key={p} className={`badge ${actionBadgeColor[action]}`}>{action}</span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white text-slate-800 px-3 py-2 rounded-xl text-xs shadow-xl border border-slate-200">
        <p className="font-medium mb-1">{label}</p>
        <p className="text-violet-600">{payload[0].value} {payload[0].name}</p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('Admin');

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: () => api.get('/logs/stats').then(r => r.data),
    enabled: isAdmin
  });

  const roleLabel = user?.roles?.map(r => r.name).join(', ') || 'User';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6 fade-in">

      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {greeting}, {user?.first_name || user?.username} 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Logged in as{' '}
            <span className="font-semibold text-violet-600">{roleLabel}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400 font-medium">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* ── Admin stat cards ── */}
      {isAdmin && stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Users"     value={stats.totals?.total_users}    icon="👥" gradient="from-violet-500 to-indigo-600" />
          <StatCard label="Active Users"    value={stats.totals?.active_users}   icon="✅" gradient="from-emerald-500 to-teal-600" />
          <StatCard label="Roles"           value={stats.totals?.total_roles}    icon="🔑" gradient="from-amber-500 to-orange-500" />
          <StatCard label="Today's Actions" value={stats.totals?.today_actions}  icon="⚡" gradient="from-rose-500 to-pink-600" />
        </div>
      )}

      {/* ── Module access cards ── */}
      <div>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Module Access</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.keys(moduleConfig).map(k => (
            <ModuleCard key={k} modKey={k} permissions={user?.permissions} />
          ))}
        </div>
        {!Object.keys(moduleConfig).some(k => user?.permissions?.includes(`${k}:read`)) && (
          <div className="card text-center py-10 text-slate-400">
            <p className="text-3xl mb-2">🔒</p>
            <p className="font-medium">No module access assigned</p>
            <p className="text-sm text-slate-300 mt-1">Contact your administrator</p>
          </div>
        )}
      </div>

      {/* ── Charts (Admin only) ── */}
      {isAdmin && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-semibold text-slate-800">Login Activity</h3>
                <p className="text-xs text-slate-400 mt-0.5">Last 7 days</p>
              </div>
              <span className="badge badge-purple">7d</span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={stats.loginActivity} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={2.5}
                  dot={{ fill: '#8b5cf6', strokeWidth: 0, r: 4 }}
                  activeDot={{ r: 6, fill: '#7c3aed' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-semibold text-slate-800">Top Actions</h3>
                <p className="text-xs text-slate-400 mt-0.5">Last 30 days</p>
              </div>
              <span className="badge badge-blue">30d</span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.actionBreakdown?.slice(0, 6)} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="action" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {stats.actionBreakdown?.slice(0, 6).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── Permissions panel (non-admin) ── */}
      {!isAdmin && (
        <div className="card">
          <h3 className="font-semibold text-slate-800 mb-4">Your Permissions</h3>
          {user?.permissions?.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {user.permissions.map(p => {
                const action = p.split(':')[1];
                return (
                  <span key={p} className={`badge ${actionBadgeColor[action] || 'badge-gray'} font-mono`}>{p}</span>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No permissions assigned yet</p>
          )}
        </div>
      )}
    </div>
  );
}
