import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import toast from 'react-hot-toast';

const ACTION_CONFIG = {
  read:   { badge: 'badge-blue',   icon: '👁️',  color: 'from-indigo-500 to-blue-600' },
  write:  { badge: 'badge-green',  icon: '✏️',  color: 'from-emerald-500 to-teal-600' },
  update: { badge: 'badge-yellow', icon: '🔄',  color: 'from-amber-500 to-orange-500' },
  delete: { badge: 'badge-red',    icon: '🗑️', color: 'from-rose-500 to-red-600' },
};

const MODULE_ICONS = { HR: '👤', Finance: '💰', Sales: '📈', Admin: '⚙️', Tasks: '✅' };

export default function PermissionsPage() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [activeModule, setActiveModule] = useState(null);
  const [form, setForm] = useState({ name: '', action: 'read', module_id: '', description: '' });

  const { data: permissions, isLoading } = useQuery({
    queryKey: ['permissions'],
    queryFn: () => api.get('/permissions').then(r => r.data)
  });

  const { data: modules } = useQuery({
    queryKey: ['modules'],
    queryFn: () => api.get('/permissions/modules').then(r => r.data)
  });

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/permissions', data),
    onSuccess: () => {
      toast.success('Permission created');
      qc.invalidateQueries(['permissions']);
      setShowForm(false);
      setForm({ name: '', action: 'read', module_id: '', description: '' });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/permissions/${id}`),
    onSuccess: () => { toast.success('Permission deleted'); qc.invalidateQueries(['permissions']); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed')
  });

  const grouped = permissions?.reduce((acc, p) => {
    const mod = p.module?.name || 'Other';
    if (!acc[mod]) acc[mod] = [];
    acc[mod].push(p);
    return acc;
  }, {});

  const moduleNames = Object.keys(grouped || {});
  const current = activeModule || moduleNames[0];

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Permissions</h1>
          <p className="page-subtitle">{permissions?.length ?? 0} permissions across {moduleNames.length} modules</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ Add Permission'}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="card border-2 border-violet-100 slide-up">
          <h3 className="font-bold text-slate-800 mb-4">New Permission</h3>
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form); }} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Name</label>
              <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="e.g. hr:read" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Action</label>
              <select className="input" value={form.action} onChange={e => setForm({ ...form, action: e.target.value })}>
                {Object.entries(ACTION_CONFIG).map(([a, cfg]) => (
                  <option key={a} value={a}>{cfg.icon} {a}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Module</label>
              <select className="input" value={form.module_id} onChange={e => setForm({ ...form, module_id: e.target.value })} required>
                <option value="">Select module...</option>
                {modules?.map(m => <option key={m.id} value={m.id}>{MODULE_ICONS[m.name] || '📦'} {m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Description</label>
              <input className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description" />
            </div>
            <div className="col-span-2">
              <button type="submit" className="btn-primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Permission'}
              </button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex gap-4">
          {/* Module tabs (vertical) */}
          <div className="shrink-0 w-40 space-y-1">
            {moduleNames.map(mod => {
              const isActive = current === mod;
              return (
                <button key={mod} onClick={() => setActiveModule(mod)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                  }`}>
                  <span>{MODULE_ICONS[mod] || '📦'}</span>
                  <span>{mod}</span>
                  <span className={`ml-auto text-xs font-bold ${isActive ? 'text-white/80' : 'text-slate-400'}`}>
                    {grouped[mod]?.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Permission table */}
          <div className="flex-1 table-wrapper">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60 flex items-center gap-2">
              <span className="text-lg">{MODULE_ICONS[current] || '📦'}</span>
              <h3 className="font-semibold text-slate-800">{current} Module</h3>
              <span className="ml-auto badge badge-gray">{grouped?.[current]?.length} permissions</span>
            </div>
            <table className="w-full text-sm">
              <thead className="table-head">
                <tr>
                  <th className="table-th">Permission</th>
                  <th className="table-th">Action</th>
                  <th className="table-th">Description</th>
                  <th className="table-th w-20">Delete</th>
                </tr>
              </thead>
              <tbody>
                {grouped?.[current]?.map(p => {
                  const cfg = ACTION_CONFIG[p.action] || {};
                  return (
                    <tr key={p.id} className="table-row">
                      <td className="table-td">
                        <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">{p.name}</span>
                      </td>
                      <td className="table-td">
                        <span className={`badge ${cfg.badge || 'badge-gray'}`}>{cfg.icon} {p.action}</span>
                      </td>
                      <td className="table-td text-slate-400">{p.description || '—'}</td>
                      <td className="table-td">
                        <button
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all"
                          onClick={() => window.confirm('Delete permission?') && deleteMutation.mutate(p.id)}
                        >✕</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
