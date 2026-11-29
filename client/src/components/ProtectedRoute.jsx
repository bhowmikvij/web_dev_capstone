import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
export default function ProtectedRoute({ admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Loading your session…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/profile" replace />;
  return <Outlet />;
}
