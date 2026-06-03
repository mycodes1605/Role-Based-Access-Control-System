import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import AnimatedBackground from '../components/AnimatedBackground';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', totp_code: '' });
  const [requires2FA, setRequires2FA] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await login(form.email, form.password, form.totp_code || undefined);
      if (result.requires2FA) {
        setRequires2FA(true);
        toast('Enter your 2FA code to continue');
      } else {
        toast.success('Welcome back!');
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AnimatedBackground />
      <div className="auth-bg" style={{ position: 'relative', zIndex: 1 }}>
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-violet-900/10 rounded-full blur-3xl" />
      </div>

      <div className="auth-card slide-up">
        {/* Logo mark */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-500/40 mb-4">
            <span className="text-white text-2xl font-black">R</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="text-slate-500 text-sm mt-1">Sign in to RBAC Enterprise</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!requires2FA ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Email</label>
                <input
                  type="email"
                  className="input-dark"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Password</label>
                <input
                  type="password"
                  className="input-dark"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">2FA Code</label>
              <input
                type="text"
                className="input-dark text-center text-2xl tracking-[0.5em] font-mono"
                placeholder="000000"
                maxLength={6}
                value={form.totp_code}
                onChange={e => setForm({ ...form, totp_code: e.target.value })}
                required
              />
              <p className="text-xs text-slate-500 mt-2 text-center">
                Enter the 6-digit code from your authenticator app
              </p>
            </div>
          )}

          <button type="submit" className="btn-primary w-full py-3 text-base mt-2" disabled={loading}>
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Signing in...
              </span>
            ) : requires2FA ? 'Verify Code' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-violet-600 hover:text-violet-700 font-semibold transition-colors">
            Create account
          </Link>
        </p>

        {/* Demo credentials */}
        <div className="mt-5 p-3.5 bg-violet-50 border border-violet-200 rounded-2xl">
          <p className="text-xs font-semibold text-violet-700 mb-1.5">Demo credentials</p>
          <p className="text-xs text-slate-600 font-mono">admin@demo.com</p>
          <p className="text-xs text-slate-600 font-mono">Admin@123</p>
        </div>
      </div>
    </div>
    </>
  );
}
