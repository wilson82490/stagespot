import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="page-status">Checking your session…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (role && user.role !== role) {
    return (
      <section className="page narrow">
        <p className="eyebrow">Hosts only</p>
        <h1>This page is for hosts.</h1>
        <p className="lede">
          You are logged in as an artist. Listing a room is available on host accounts.
        </p>
      </section>
    );
  }

  return children;
}
