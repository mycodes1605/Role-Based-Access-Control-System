import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const roleGradients = {
  Admin:    'from-rose-500 to-pink-600',
  Manager:  'from-amber-500 to-orange-500',
  Employee: 'from-emerald-500 to-teal-600',
};
const roleBadges = {
  Admin: 'badge-red', Manager: 'badge-yellow', Employee: 'badge-green'
};
const actionBadge = { read: 'badge-blue', write: 'badge-green', update: 'badge-yellow', delete: 'badge-red' };

export default function ProfilePage() {
  const { user, fetchMe } = useAuth();
  const [tab, setTab] = useState('profile');
  const [qrCode, setQrCode] = useState(null);
  const [totpToken, setTotpToken] = useState('');
  const [passwordForm, setPasswordForm] = useState({ newPass: '', confirm: '' });

  const setup2FA = useMutation({
    mutationFn: () => api.post('/auth/2fa/setup'),
    onSuccess: ({ data }) => setQrCode(data.qrCode)
  });

  const verify2FA = useMutation({
    mutationFn: () => api.post('/auth/2fa/verify', { token: totpToken }),
    onSuccess: () => { toast.success('2FA enabled!'); fetchMe(); setQrCode(null); }
  });

  const changePassword = useMutation({
    mutationFn: () => api.put(`/users/${user.id}`, { password: passwordForm.newPass }),
    onSuccess: () => { toast.success('Password updated'); setPasswordForm({ newPass: '', confirm: '' }); },
    onError: () => toast.error('Failed to update password')
  });

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (passwordForm.newPass !== passwordForm.confirm) return toast.error('Passwords do not match');
    if (passwordForm.newPass.length < 8) return toast.error('Password too short');
    changePassword.mutate();
  };

  const primaryRole = user?.roles?.[0]?.name || 'User';
  const initials = (user?.first_name?.[0] || user?.username?.[0] || '?').toUpperCase();
  const tabs = [
    { id: 'profile',  label: 'Profile',  icon: '👤' },
    { id: 'security', label: 'Security', icon: '🔒' },
    { id: '2fa',      label: '2FA',      icon: '🔐' },
  ];

  return (
    <div className="max-w-2xl space-y-6 fade-in">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
      </div>

      {/* Avatar card */}
      <div className="card">
        <div className="flex items-center gap-5">
          <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${roleGradients[primaryRole] || 'from-slate-500 to-slate-600'} flex items-center justify-center text-white text-2xl font-black shadow-xl`}>
            {initials}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-900">
              {user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user?.username}
            </h2>
            <p className="text-slate-400 text-sm mt-0.5">@{user?.username} · {user?.email}</p>
            <div className="flex gap-1.5 mt-2 flex-wrap">
              {user?.roles?.map(r => (
                <span key={r.id} className={`badge ${roleBadges[r.name] || 'badge-gray'}`}>
                  {r.name} · L{r.level}
                </span>
              ))}
            </div>
          </div>
          {user?.two_factor_enabled && (
            <span className="badge badge-green shrink-0">🔐 2FA On</span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-2xl">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              tab === t.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Profile tab */}
      {tab === 'profile' && (
        <div className="card space-y-5 slide-up">
          <h3 className="font-bold text-slate-800">Account Information</h3>

          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'First Name', value: user?.first_name || '—' },
              { label: 'Last Name',  value: user?.last_name  || '—' },
              { label: 'Username',   value: `@${user?.username}` },
              { label: 'Email',      value: user?.email },
            ].map(item => (
              <div key={item.label} className="bg-slate-50 rounded-xl p-3">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">{item.label}</p>
                <p className="text-sm font-medium text-slate-700">{item.value}</p>
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Permissions ({user?.permissions?.length || 0})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {user?.permissions?.length > 0
                ? user.permissions.map(p => {
                    const action = p.split(':')[1];
                    return (
                      <span key={p} className={`badge ${actionBadge[action] || 'badge-gray'} font-mono`}>{p}</span>
                    );
                  })
                : <p className="text-sm text-slate-400">No permissions assigned</p>
              }
            </div>
          </div>
        </div>
      )}

      {/* Security tab */}
      {tab === 'security' && (
        <div className="card slide-up">
          <h3 className="font-bold text-slate-800 mb-5">Change Password</h3>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">New Password</label>
              <input type="password" className="input" value={passwordForm.newPass}
                onChange={e => setPasswordForm({ ...passwordForm, newPass: e.target.value })}
                placeholder="Min 8 characters" required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Confirm Password</label>
              <input type="password" className="input" value={passwordForm.confirm}
                onChange={e => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                placeholder="Repeat new password" required />
            </div>
            <button type="submit" className="btn-primary" disabled={changePassword.isPending}>
              {changePassword.isPending ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}

      {/* 2FA tab */}
      {tab === '2fa' && (
        <div className="card slide-up space-y-5">
          <div>
            <h3 className="font-bold text-slate-800">Two-Factor Authentication</h3>
            <p className="text-sm text-slate-400 mt-1">Add an extra layer of security with an authenticator app</p>
          </div>

          {user?.two_factor_enabled ? (
            <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white text-lg">✓</div>
              <div>
                <p className="font-semibold text-emerald-800">2FA is enabled</p>
                <p className="text-sm text-emerald-600">Your account is protected with two-factor authentication</p>
              </div>
            </div>
          ) : (
            <>
              {!qrCode ? (
                <button className="btn-primary" onClick={() => setup2FA.mutate()} disabled={setup2FA.isPending}>
                  {setup2FA.isPending ? 'Setting up...' : '🔐 Set Up 2FA'}
                </button>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-slate-600 font-medium">Scan this QR code with Google Authenticator or Authy:</p>
                  <div className="p-4 bg-white border-2 border-slate-200 rounded-2xl inline-block">
                    <img src={qrCode} alt="2FA QR Code" className="w-44 h-44" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Verification Code</label>
                    <input
                      className="input max-w-xs text-center text-2xl tracking-[0.5em] font-mono"
                      maxLength={6}
                      value={totpToken}
                      onChange={e => setTotpToken(e.target.value)}
                      placeholder="000000"
                    />
                  </div>
                  <button className="btn-success" onClick={() => verify2FA.mutate()} disabled={verify2FA.isPending || totpToken.length !== 6}>
                    {verify2FA.isPending ? 'Verifying...' : '✓ Verify & Enable 2FA'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
