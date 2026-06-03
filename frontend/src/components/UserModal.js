import React, { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import toast from 'react-hot-toast';

const roleColors = { Admin: 'from-rose-500 to-pink-600', Manager: 'from-amber-500 to-orange-500', Employee: 'from-emerald-500 to-teal-600' };

export default function UserModal({ mode, user, onClose }) {
  const qc = useQueryClient();
  const isEdit = mode === 'edit';

  const [form, setForm] = useState({
    username: '', email: '', password: '', first_name: '', last_name: '',
    is_active: true, role_ids: []
  });

  const { data: roles } = useQuery({
    queryKey: ['roles-list'],
    queryFn: () => api.get('/roles').then(r => r.data)
  });

  useEffect(() => {
    if (isEdit && user) {
      setForm({
        username: user.username || '',
        email: user.email || '',
        password: '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        is_active: user.is_active,
        role_ids: user.Roles?.map(r => r.id) || []
      });
    }
  }, [isEdit, user]);

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/users/${user.id}`, data) : api.post('/users', data),
    onSuccess: () => {
      toast.success(isEdit ? 'User updated' : 'User created');
      qc.invalidateQueries(['users']);
      onClose();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Operation failed')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (isEdit && !payload.password) delete payload.password;
    mutation.mutate(payload);
  };

  const toggleRole = (id) => {
    setForm(f => ({
      ...f,
      role_ids: f.role_ids.includes(id) ? f.role_ids.filter(r => r !== id) : [...f.role_ids, id]
    }));
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{isEdit ? 'Edit User' : 'Create User'}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{isEdit ? `Editing @${user?.username}` : 'Add a new team member'}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all text-lg">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">First Name</label>
              <input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} placeholder="John" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Last Name</label>
              <input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} placeholder="Doe" />
            </div>
          </div>

          {!isEdit && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Username *</label>
              <input className="input" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required placeholder="johndoe" />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Email *</label>
            <input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required placeholder="john@example.com" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
              Password {isEdit && <span className="text-slate-300 normal-case font-normal ml-1">(leave blank to keep)</span>}
            </label>
            <input type="password" className="input" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              required={!isEdit}
              placeholder={isEdit ? 'Leave blank to keep current' : 'Min 8 characters'} />
          </div>

          {isEdit && (
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className={`relative w-10 h-6 rounded-full transition-colors ${form.is_active ? 'bg-emerald-500' : 'bg-slate-200'}`}
                onClick={() => setForm({ ...form, is_active: !form.is_active })}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${form.is_active ? 'left-5' : 'left-1'}`} />
              </div>
              <span className="text-sm font-medium text-slate-700">Account Active</span>
            </label>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Assign Roles</label>
            <div className="flex flex-wrap gap-2">
              {roles?.map(role => {
                const selected = form.role_ids.includes(role.id);
                return (
                  <button key={role.id} type="button" onClick={() => toggleRole(role.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all ${
                      selected
                        ? `bg-gradient-to-r ${roleColors[role.name] || 'from-violet-500 to-indigo-600'} text-white border-transparent shadow-md`
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}>
                    {role.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving...
                </span>
              ) : isEdit ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
