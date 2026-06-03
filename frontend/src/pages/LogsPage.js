import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';

const STATUS_CONFIG = {
  success: { badge: 'badge-green', dot: 'bg-emerald-400', icon: '✓' },
  failure: { badge: 'badge-red',   dot: 'bg-rose-400',    icon: '✕' },
  warning: { badge: 'badge-yellow', dot: 'bg-amber-400',  icon: '!' },
};

const ACTION_COLORS = {
  LOGIN:         'bg-indigo-50 text-indigo-700',
  LOGOUT:        'bg-slate-100 text-slate-600',
  CREATE_USER:   'bg-emerald-50 text-emerald-700',
  UPDATE_USER:   'bg-amber-50 text-amber-700',
  DELETE_USER:   'bg-rose-50 text-rose-700',
  CREATE_TASK:   'bg-violet-50 text-violet-700',
  UPDATE_TASK:   'bg-blue-50 text-blue-700',
  DELETE_TASK:   'bg-rose-50 text-rose-700',
};

function formatTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString();
}

export default function LogsPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ action: '', status: '', from: '', to: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['logs', page, filters],
    queryFn: () => {
      const params = new URLSearchParams({ page, limit: 20, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) });
      return api.get(`/logs?${params}`).then(r => r.data);
    }
  });

  const setFilter = (k) => (e) => { setFilters(f => ({ ...f, [k]: e.target.value })); setPage(1); };

  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-subtitle">{data?.total ?? 0} total events recorded</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          <span className="text-xs text-slate-500 font-medium">Live</span>
        </div>
      </div>

      {/* Filters */}
      <div className="card py-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Action</label>
            <input className="input text-sm" placeholder="e.g. LOGIN" value={filters.action} onChange={setFilter('action')} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Status</label>
            <select className="input text-sm" value={filters.status} onChange={setFilter('status')}>
              <option value="">All statuses</option>
              <option value="success">✓ Success</option>
              <option value="failure">✕ Failure</option>
              <option value="warning">! Warning</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">From</label>
            <input type="date" className="input text-sm" value={filters.from} onChange={setFilter('from')} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">To</label>
            <input type="date" className="input text-sm" value={filters.to} onChange={setFilter('to')} />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table className="w-full text-sm">
          <thead className="table-head">
            <tr>
              <th className="table-th">Event</th>
              <th className="table-th">User</th>
              <th className="table-th">Action</th>
              <th className="table-th">Resource</th>
              <th className="table-th">IP</th>
              <th className="table-th">Status</th>
              <th className="table-th">Time</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="text-center py-16">
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <div className="w-8 h-8 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin" />
                  <span className="text-sm">Loading logs...</span>
                </div>
              </td></tr>
            ) : data?.logs?.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-16 text-slate-400">
                <p className="text-3xl mb-2">📋</p>
                <p className="font-medium">No logs found</p>
              </td></tr>
            ) : data?.logs?.map((log, i) => {
              const sc = STATUS_CONFIG[log.status] || STATUS_CONFIG.success;
              const ac = ACTION_COLORS[log.action] || 'bg-slate-100 text-slate-600';
              return (
                <tr key={log.id} className="table-row group">
                  <td className="table-td">
                    <span className="text-xs text-slate-400 font-mono">#{log.id}</span>
                  </td>
                  <td className="table-td">
                    {log.user ? (
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                          {log.user.username[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-700">{log.user.username}</p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-300 italic">System</span>
                    )}
                  </td>
                  <td className="table-td">
                    <span className={`inline-block px-2 py-0.5 rounded-lg text-xs font-semibold font-mono ${ac}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="table-td text-slate-500 text-xs">
                    {log.resource ? (
                      <span>{log.resource}{log.resource_id ? <span className="text-slate-400"> #{log.resource_id}</span> : ''}</span>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="table-td">
                    <span className="font-mono text-xs text-slate-400">{log.ip_address || '—'}</span>
                  </td>
                  <td className="table-td">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                      <span className={`badge ${sc.badge}`}>{log.status}</span>
                    </div>
                  </td>
                  <td className="table-td">
                    <span className="text-xs text-slate-400 whitespace-nowrap" title={new Date(log.created_at).toLocaleString()}>
                      {formatTime(log.created_at)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {data && data.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/60">
            <span className="text-xs text-slate-500 font-medium">{data.total} events total</span>
            <div className="flex items-center gap-1">
              <button className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 transition-colors text-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹</button>
              <span className="text-xs text-slate-600 px-3 font-medium">{page} / {data.pages}</span>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 transition-colors text-sm" disabled={page === data.pages} onClick={() => setPage(p => p + 1)}>›</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
