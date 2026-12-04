import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

export default function Login() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const destination = location.state?.from || '/dashboard';

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not log in.'));
      setSubmitting(false);
    }
  }

  if (loading) return <p className="page-status">Checking your session…</p>;
  if (user && !submitting) return <Navigate to={destination} replace />;

  return (
    <section className="auth-page">
      <form className="auth-card stack-form" onSubmit={handleSubmit}>
        <p className="eyebrow">Welcome back</p>
        <h1>Log in</h1>
        <label>
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
        </label>
        {error ? <p className="alert">{error}</p> : null}
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
        <p className="fine-print">
          New here? <Link to="/register">Create an account</Link>
        </p>
        <p className="fine-print">
          Demo after seeding: artist@stagespot.dev or host@stagespot.dev, password StageSpot123.
        </p>
      </form>
    </section>
  );
}
