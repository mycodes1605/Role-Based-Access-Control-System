import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import RolesPage from './pages/RolesPage';
import PermissionsPage from './pages/PermissionsPage';
import LogsPage from './pages/LogsPage';
import ProfilePage from './pages/ProfilePage';
import TasksPage from './pages/TasksPage';

// Route guard: redirect to login if not authenticated
const PrivateRoute = ({ children, roles }) => {
  const { user, loading, hasRole } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !hasRole(...roles)) return <Navigate to="/dashboard" replace />;
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <RegisterPage />} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<Navigate to="/dashboard" />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="users" element={<PrivateRoute roles={['Admin', 'Manager']}><UsersPage /></PrivateRoute>} />
        <Route path="roles" element={<PrivateRoute roles={['Admin']}><RolesPage /></PrivateRoute>} />
        <Route path="permissions" element={<PrivateRoute roles={['Admin']}><PermissionsPage /></PrivateRoute>} />
        <Route path="logs" element={<PrivateRoute roles={['Admin']}><LogsPage /></PrivateRoute>} />
        <Route path="tasks" element={<PrivateRoute><TasksPage /></PrivateRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
