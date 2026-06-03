import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import UserModal from '../components/UserModal';

const roleStyle = {
  Admin:    'badge-red',
  Manager:  'badge-yellow',
  Employee: 'badge-green',
};

export default function UsersPage() {
  const { hasRole } = useAuth();
  const qc = useQueryClient();
  const isAdmin = hasRole('Admin');

  const [page, setPage]   = useState(1);
  const [search, setSearch] = useState('');
  const [modal, setModal]  = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search],
    queryFn: () => api.get(`/users?page=${page}&limit=10&search=${search}`).then(r => r.data)
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/users/${id}`),
    onSuccess: () => { toast.success('User deleted'); qc.invalidateQueries(['users']); },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed')
  });

  const unlockMutation = useMutation({
    mutationFn: (id) => api.post(`/users/${id}/unlock`),
    onSuccess: () => { toast.success('User unlocked'); qc.invalidateQueries(['users']); }
  });

  const handleBulkUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { data } = await api.post('/users/bulk-upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(`Uploaded: ${data.created} users created`);
      qc.invalidateQueries(['users']);
    } catch {
      toast.error('Bulk upload failed');
    }
    e.target.value = '';
  };

  const avatarColors = ['from-violet-500 to-indigo-600', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-500', 'from-rose-500 to-pink-600', 'from-cyan-500 to-blue-600'];

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">{data?.total ?? 0} total members</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <>
              <label className="btn-secondary cursor-pointer">
                <span>↑</span> Import CSV
                <input type="file" accept=".csv" className="hidden" onChange={handleBulkUpload} />
              </label>
              <button className="btn-primary" onClick={() => setModal({ mode: 'create' })}>
                + Add User
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
        <input
          className="input pl-9"
          placeholder="Search by name, email, username..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table className="w-full text-sm">
          <thead className="table-head">
            <tr>
              {['Member', 'Email', 'Username', 'Roles', 'Status', isAdmin ? 'Actions' : ''].filter(Boolean).map(h => (
                <th key={h} className="table-th">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-16">
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <div className="w-8 h-8 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin" />
                  <span className="text-sm">Loading...</span>
                </div>
              </td></tr>
            ) : data?.users?.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-16 text-slate-400">
                <p className="text-3xl mb-2">👥</p>
                <p className="font-medium">No users found</p>
              </td></tr>
            ) : data?.users?.map((user, i) => (
              <tr key={user.id} className="table-row">
                <td className="table-td">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarColors[i % avatarColors.length]} flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0`}>
                      {(user.first_name?.[0] || user.username[0]).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">
                        {user.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user.username}
                      </p>
                      <p className="text-xs text-slate-400">ID #{user.id}</p>
                    </div>
                  </div>
                </td>
                <td className="table-td text-slate-500">{user.email}</td>
                <td className="table-td">
                  <span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">@{user.username}</span>
                </td>
                <td className="table-td">
                  <div className="flex gap-1 flex-wrap">
                    {user.Roles?.map(r => (
                      <span key={r.id} className={`badge ${roleStyle[r.name] || 'badge-gray'}`}>{r.name}</span>
                    ))}
                    {!user.Roles?.length && <span className="text-slate-300 text-xs">—</span>}
                  </div>
                </td>
                <td className="table-td">
                  {user.locked_until && new Date() < new Date(user.locked_until)
                    ? <span className="badge badge-red">🔒 Locked</span>
                    : user.is_active
                      ? <span className="badge badge-green">● Active</span>
                      : <span className="badge badge-gray">● Inactive</span>
                  }
                </td>
                {isAdmin && (
                  <td className="table-td">
                    <div className="flex items-center gap-1">
                      <button
                        className="px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        onClick={() => setModal({ mode: 'edit', user })}
                      >Edit</button>
                      {user.locked_until && new Date() < new Date(user.locked_until) && (
                        <button
                          className="px-2.5 py-1 text-xs font-medium text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          onClick={() => unlockMutation.mutate(user.id)}
                        >Unlock</button>
                      )}
                      <button
                        className="px-2.5 py-1 text-xs font-medium text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                        onClick={() => window.confirm('Delete this user?') && deleteMutation.mutate(user.id)}
                      >Delete</button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {data && data.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/60">
            <span className="text-xs text-slate-500 font-medium">{data.total} users total</span>
            <div className="flex items-center gap-1">
              <button className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 transition-colors text-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
              <span className="text-xs text-slate-600 px-3 font-medium">{page} / {data.pages}</span>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 transition-colors text-sm" disabled={page === data.pages} onClick={() => setPage(p => p + 1)}>›</button>
            </div>
          </div>
        )}
      </div>

      {modal && <UserModal mode={modal.mode} user={modal.user} onClose={() => setModal(null)} />}
    </div>
  );
}
