import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      setUser(null);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (localStorage.getItem('accessToken')) fetchMe();
    else setLoading(false);
  }, [fetchMe]);

  const login = async (email, password, totp_code) => {
    const { data } = await api.post('/auth/login', { email, password, totp_code });
    if (data.requires2FA) return { requires2FA: true };
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.clear();
    setUser(null);
  };

  // Helper: check if user has a role
  const hasRole = (...roles) => user?.roles?.some(r => roles.includes(r.name));

  // Helper: check if user has a permission
  const hasPermission = (perm) => user?.permissions?.includes(perm);

  // Helper: get max role level
  const maxLevel = () => Math.max(...(user?.roles?.map(r => r.level) || [0]));

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole, hasPermission, maxLevel, fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
