import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import toast from 'react-hot-toast';

const levelConfig = {
  3: { label: 'Admin',    color: 'from-rose-500 to-pink-600',     badge: 'badge-red' },
  2: { label: 'Manager',  color: 'from-amber-500 to-orange-500',  badge: 'badge-yellow' },
  1: { label: 'Employee', color: 'from-emerald-500 to-teal-600',  badge: 'badge-green' },
  0: { label: 'Custom',   color: 'from-slate-400 to-slate-600',   badge: 'badge-gray' },
};
const ACTION_BADGE = { read: 'badge-blue', write: 'badge-green', update: 'badge-yellow', delete: 'badge-red' };

function RoleModal({ role, permissions, onClose }) {
  const qc = useQueryClient();
  const isEdit = !!role;
  const [form, setForm] = useState({
    name: role?.name || '',
    description: role?.description || '',
    level: role?.level ?? 1,
    permission_ids: role?.Permissions?.map(p => p.id) || []
  });

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/roles/${role.id}`, data) : api.post('/roles', data),
    onSuccess: () => { toast.success(isEdit ? 'Role updated' : 'Role created'); qc.invalidateQueries(['roles']); onClose(); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed')
  });

  const togglePerm = (id) => setForm(f => ({
    ...f,
    permission_ids: f.permission_ids.includes(id) ? f.permission_ids.filter(p => p !== id) : [...f.permission_ids, id]
  }));

  const grouped = permissions?.reduce((acc, p) => {
    const mod = p.module?.name || 'Other';
    if (!acc[mod]) acc[mod] = [];
    acc[mod].push(p);
    return acc;
  }, {});

  const cfg = levelConfig[form.level] || levelConfig[0];

  return (
    <div className="modal-overlay">
      <div className="modal-panel max-w-lg">
        <div className="modal-header">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{isEdit ? 'Edit Role' : 'Create Role'}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{isEdit ? `Editing ${role.name}` : 'Define a new access role'}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all text-lg">✕</button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(form); }} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Role Name *</label>
            <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="e.g. HR Manager" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Description</label>
            <textarea className="input" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What can this role do?" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Hierarchy Level</label>
            <div className="grid grid-cols-4 gap-2">
              {[3, 2, 1, 0].map(lvl => {
                const c = levelConfig[lvl];
                return (
                  <button key={lvl} type="button" onClick={() => setForm({ ...form, level: lvl })}
                    className={`py-2 px-1 rounded-xl text-xs font-semibold border-2 transition-all ${
                      form.level === lvl
                        ? `bg-gradient-to-r ${c.color} text-white border-transparent shadow-md`
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}>
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">
              Permissions
              <span className="ml-2 normal-case font-normal text-slate-400">({form.permission_ids.length} selected)</span>
            </label>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {Object.entries(grouped || {}).map(([mod, perms]) => (
                <div key={mod} className="bg-slate-50 rounded-xl p-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">{mod}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {perms.map(p => {
                      const sel = form.permission_ids.includes(p.id);
                      return (
                        <button key={p.id} type="button" onClick={() => togglePerm(p.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                            sel
                              ? `bg-gradient-to-r ${ACTION_BADGE[p.action] === 'badge-blue' ? 'from-indigo-500 to-blue-600' : ACTION_BADGE[p.action] === 'badge-green' ? 'from-emerald-500 to-teal-600' : ACTION_BADGE[p.action] === 'badge-yellow' ? 'from-amber-500 to-orange-500' : 'from-rose-500 to-red-600'} text-white border-transparent`
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}>
                          {p.action}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : isEdit ? 'Update Role' : 'Create Role'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function RolesPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState(null);

  const { data: roles, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get('/roles').then(r => r.data)
  });

  const { data: permissions } = useQuery({
    queryKey: ['permissions'],
    queryFn: () => api.get('/permissions').then(r => r.data)
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/roles/${id}`),
    onSuccess: () => { toast.success('Role deleted'); qc.invalidateQueries(['roles']); },
    onError: (err) => toast.error(err.response?.data?.message || 'Cannot delete')
  });

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Roles</h1>
          <p className="page-subtitle">{roles?.length ?? 0} roles configured</p>
        </div>
        <button className="btn-primary" onClick={() => setModal({ role: null })}>+ Create Role</button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles?.map(role => {
            const cfg = levelConfig[role.level] || levelConfig[0];
            return (
              <div key={role.id} className="card hover:shadow-md hover:shadow-slate-200/70 transition-all duration-200 group">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cfg.color} flex items-center justify-center text-white font-bold text-sm shadow-md`}>
                      {role.name[0]}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{role.name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{role.description || 'No description'}</p>
                    </div>
                  </div>
                  <span className={`badge ${cfg.badge} shrink-0`}>L{role.level}</span>
                </div>

                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Permissions</p>
                    <span className="text-xs text-slate-400">{role.Permissions?.length || 0} total</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {role.Permissions?.slice(0, 8).map(p => (
                      <span key={p.id} className={`badge ${ACTION_BADGE[p.action] || 'badge-gray'}`}>{p.name}</span>
                    ))}
                    {role.Permissions?.length > 8 && (
                      <span className="badge badge-gray">+{role.Permissions.length - 8}</span>
                    )}
                    {!role.Permissions?.length && (
                      <span className="text-xs text-slate-300">No permissions</span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-3 border-t border-slate-100">
                  <button className="btn-secondary flex-1 py-1.5 text-xs" onClick={() => setModal({ role })}>Edit</button>
                  <button className="btn-danger flex-1 py-1.5 text-xs"
                    onClick={() => window.confirm('Delete this role?') && deleteMutation.mutate(role.id)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal !== null && (
        <RoleModal role={modal.role} permissions={permissions} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
