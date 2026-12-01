import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// UX guard only - the API independently enforces every role rule.
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="container center muted">Loading…</div>;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (roles && !roles.includes(user.role))
    return (
      <div className="container center">
        <h2>403 – Not allowed</h2>
        <p className="muted">Your role ({user.role}) cannot access this page.</p>
      </div>
    );
  return children;
}
