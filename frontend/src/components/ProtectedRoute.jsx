import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const LoadingScreen = () => (
  <p role="status" className="flex h-screen items-center justify-center text-muted">Loading…</p>
);

// Allows only role="user". Redirects admin/agent to /admin/dashboard.
export const UserProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin' || user.role === 'agent') {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return children;
};

// Allows role="admin" or "agent". Redirects regular users to /user/dashboard.
export const AdminProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'user') {
    return <Navigate to="/user/dashboard" replace />;
  }
  return children;
};
