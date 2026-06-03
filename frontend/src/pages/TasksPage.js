import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const PRIORITY_CONFIG = {
  low:    { label: 'Low',    color: 'bg-slate-100 text-slate-500',    dot: 'bg-slate-400',    ring: 'ring-slate-200' },
  medium: { label: 'Medium', color: 'bg-blue-50 text-blue-600',       dot: 'bg-blue-400',     ring: 'ring-blue-100' },
  high:   { label: 'High',   color: 'bg-orange-50 text-orange-600',   dot: 'bg-orange-400',   ring: 'ring-orange-100' },
  urgent: { label: 'Urgent', color: 'bg-rose-50 text-rose-600',       dot: 'bg-rose-500',     ring: 'ring-rose-100', pulse: true },
};

const STATUS_CONFIG = {
  pending:     { color: 'bg-amber-50 text-amber-700',    icon: '⏳', label: 'Pending' },
  in_progress: { color: 'bg-indigo-50 text-indigo-700',  icon: '🔄', label: 'In Progress' },
  completed:   { color: 'bg-emerald-50 text-emerald-700', icon: '✅', label: 'Completed' },
  cancelled:   { color: 'bg-slate-100 text-slate-500',   icon: '✕',  label: 'Cancelled' },
};

const ROLE_GRADIENTS = { Admin: 'from-rose-500 to-pink-600', Manager: 'from-amber-500 to-orange-500', Employee: 'from-emerald-500 to-teal-600' };

// ─── Task Modal ──────────────────────────────────────────────────────────────
function TaskModal({ task, onClose }) {
  const qc = useQueryClient();
  const { hasRole } = useAuth();
  const isEdit = !!task;
  const canManage = hasRole('Admin', 'Manager');

  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    assigned_to: task?.assigned_to || '',
    role_id: task?.role_id || '',
    priority: task?.priority || 'medium',
    status: task?.status || 'pending',
    due_date: task?.due_date || ''
  });

  const { data: users } = useQuery({
    queryKey: ['users-list'],
    queryFn: () => api.get('/users?limit=100').then(r => r.data.users),
    enabled: canManage
  });

  const { data: roles } = useQuery({
    queryKey: ['roles-list'],
    queryFn: () => api.get('/roles').then(r => r.data)
  });

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/tasks/${task.id}`, data) : api.post('/tasks', data),
    onSuccess: () => {
      toast.success(isEdit ? 'Task updated' : 'Task created');
      qc.invalidateQueries(['tasks']);
      qc.invalidateQueries(['task-stats']);
      onClose();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Operation failed')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (!payload.assigned_to) delete payload.assigned_to;
    if (!payload.role_id) delete payload.role_id;
    if (!payload.due_date) delete payload.due_date;
    mutation.mutate(payload);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel max-w-lg">
        <div className="modal-header">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{isEdit ? 'Edit Task' : 'New Task'}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{isEdit ? `Editing task #${task.id}` : 'Create and assign work'}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all text-lg">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Title *</label>
            <input className="input" value={form.title} required onChange={e => setForm({ ...form, title: e.target.value })} placeholder="What needs to be done?" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Description</label>
            <textarea className="input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Add more details..." />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Priority</label>
              <select className="input" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                <option value="low">🟢 Low</option>
                <option value="medium">🔵 Medium</option>
                <option value="high">🟠 High</option>
                <option value="urgent">🔴 Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Status</label>
              <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>{v.icon} {v.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Due Date</label>
            <input type="date" className="input" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
          </div>

          {canManage && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Assign to User</label>
                <select className="input" value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })}>
                  <option value="">— Unassigned —</option>
                  {users?.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.first_name ? `${u.first_name} ${u.last_name || ''}`.trim() : u.username}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Assign to Role</label>
                <select className="input" value={form.role_id} onChange={e => setForm({ ...form, role_id: e.target.value })}>
                  <option value="">— No role —</option>
                  {roles?.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving...
                </span>
              ) : isEdit ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Inline status select ────────────────────────────────────────────────────
function StatusSelect({ task }) {
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: (status) => api.put(`/tasks/${task.id}`, { status }),
    onSuccess: () => { toast.success('Status updated'); qc.invalidateQueries(['tasks']); },
    onError: (err) => toast.error(err.response?.data?.message || 'Update failed')
  });

  const cfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending;
  return (
    <select
      className={`text-xs px-2.5 py-1 rounded-xl font-semibold border-0 cursor-pointer outline-none transition-all ${cfg.color}`}
      value={task.status}
      onChange={e => mutation.mutate(e.target.value)}
      disabled={mutation.isPending}
    >
      {Object.entries(STATUS_CONFIG).map(([k, v]) => (
        <option key={k} value={k}>{v.icon} {v.label}</option>
      ))}
    </select>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function TasksPage() {
  const { hasRole } = useAuth();
  const qc = useQueryClient();
  const isAdmin = hasRole('Admin');
  const canManage = hasRole('Admin', 'Manager');
  const [modal, setModal] = useState(null);
  const [filters, setFilters] = useState({ status: '', priority: '', page: 1 });

  const { data, isLoading } = useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => {
      const params = new URLSearchParams({ page: filters.page, limit: 20 });
      if (filters.status) params.append('status', filters.status);
      if (filters.priority) params.append('priority', filters.priority);
      return api.get(`/tasks?${params}`).then(r => r.data);
    }
  });

  const { data: stats } = useQuery({
    queryKey: ['task-stats'],
    queryFn: () => api.get('/tasks/stats').then(r => r.data),
    enabled: canManage
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      toast.success('Task deleted');
      qc.invalidateQueries(['tasks']);
      qc.invalidateQueries(['task-stats']);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed')
  });

  const isOverdue = (due_date, status) =>
    due_date && status !== 'completed' && status !== 'cancelled' && new Date(due_date) < new Date();

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">
            {canManage ? 'Assign and track work across your team' : 'Your assigned work items'}
          </p>
        </div>
        {canManage && (
          <button className="btn-primary" onClick={() => setModal('create')}>+ New Task</button>
        )}
      </div>

      {/* Stats */}
      {canManage && stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total',       value: stats.total,       icon: '📋', grad: 'from-slate-400 to-slate-500' },
            { label: 'Pending',     value: stats.pending,     icon: '⏳', grad: 'from-amber-400 to-orange-500' },
            { label: 'In Progress', value: stats.in_progress, icon: '🔄', grad: 'from-indigo-500 to-violet-600' },
            { label: 'Completed',   value: stats.completed,   icon: '✅', grad: 'from-emerald-500 to-teal-600' },
            { label: 'Urgent',      value: stats.urgent,      icon: '🔴', grad: 'from-rose-500 to-red-600' },
          ].map(s => (
            <div key={s.label} className="card py-3 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${s.grad} flex items-center justify-center text-base shadow-md shrink-0`}>
                  {s.icon}
                </div>
                <div>
                  <p className="text-xl font-bold text-slate-800">{s.value ?? 0}</p>
                  <p className="text-[11px] text-slate-400 font-medium leading-tight">{s.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'status', options: [['', 'All Statuses'], ['pending', '⏳ Pending'], ['in_progress', '🔄 In Progress'], ['completed', '✅ Completed'], ['cancelled', '✕ Cancelled']] },
          { key: 'priority', options: [['', 'All Priorities'], ['urgent', '🔴 Urgent'], ['high', '🟠 High'], ['medium', '🔵 Medium'], ['low', '🟢 Low']] },
        ].map(f => (
          <select
            key={f.key}
            className="input max-w-[170px] text-sm"
            value={filters[f.key]}
            onChange={e => setFilters(prev => ({ ...prev, [f.key]: e.target.value, page: 1 }))}
          >
            {f.options.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
          </select>
        ))}
        {(filters.status || filters.priority) && (
          <button className="btn-ghost text-xs" onClick={() => setFilters({ status: '', priority: '', page: 1 })}>
            Clear filters ✕
          </button>
        )}
      </div>

      {/* Task cards */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin" />
        </div>
      ) : data?.tasks?.length === 0 ? (
        <div className="card text-center py-20">
          <p className="text-5xl mb-3">📭</p>
          <p className="text-slate-500 font-semibold">No tasks found</p>
          <p className="text-sm text-slate-400 mt-1">
            {filters.status || filters.priority ? 'Try clearing your filters' : canManage ? 'Create your first task to get started' : 'No tasks assigned to you yet'}
          </p>
          {canManage && !filters.status && !filters.priority && (
            <button className="btn-primary mt-5" onClick={() => setModal('create')}>Create Task</button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.tasks.map(task => {
            const pc = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
            const sc = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending;
            const overdue = isOverdue(task.due_date, task.status);

            return (
              <div key={task.id}
                className={`card flex flex-col gap-3 hover:shadow-md hover:shadow-slate-200/70 transition-all duration-200 ${
                  overdue ? 'border-rose-200 bg-rose-50/20' : ''
                }`}>

                {/* Title + priority */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-800 leading-snug text-sm flex-1">{task.title}</h3>
                  <div className={`flex items-center gap-1 px-2 py-0.5 rounded-xl text-[11px] font-bold ring-1 shrink-0 ${pc.color} ${pc.ring}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${pc.dot} ${pc.pulse ? 'animate-pulse' : ''}`} />
                    {pc.label}
                  </div>
                </div>

                {/* Description */}
                {task.description && (
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{task.description}</p>
                )}

                {/* Meta chips */}
                <div className="flex flex-wrap gap-1.5">
                  {task.role?.name && (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xl text-[11px] font-semibold bg-gradient-to-r ${ROLE_GRADIENTS[task.role.name] || 'from-slate-400 to-slate-500'} text-white`}>
                      {task.role.name}
                    </span>
                  )}
                  {task.assignee && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl text-[11px] font-medium bg-indigo-50 text-indigo-600">
                      👤 {task.assignee.first_name || task.assignee.username}
                    </span>
                  )}
                  {task.due_date && (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xl text-[11px] font-medium ${
                      overdue ? 'bg-rose-100 text-rose-600 font-bold' : 'bg-slate-100 text-slate-500'
                    }`}>
                      📅 {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      {overdue && ' · Overdue'}
                    </span>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 mt-auto">
                  <StatusSelect task={task} />
                  <div className="flex items-center gap-1">
                    {canManage && (
                      <button
                        className="px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        onClick={() => setModal(task)}
                      >Edit</button>
                    )}
                    {isAdmin && (
                      <button
                        className="px-2.5 py-1 text-xs font-medium text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                        onClick={() => window.confirm('Delete this task?') && deleteMutation.mutate(task.id)}
                      >Delete</button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {data && data.pages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">{data.total} tasks total</span>
          <div className="flex items-center gap-1">
            <button className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 transition-colors text-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}>‹</button>
            <span className="text-xs text-slate-600 px-3 font-medium">{filters.page} / {data.pages}</span>
            <button className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 transition-colors text-sm" disabled={filters.page === data.pages} onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}>›</button>
          </div>
        </div>
      )}

      {modal !== null && (
        <TaskModal task={modal === 'create' ? null : modal} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
