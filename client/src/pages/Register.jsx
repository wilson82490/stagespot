import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

export default function Register() {
  const { register, user, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'ARTIST',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const created = await register(form);
      navigate(created.role === 'HOST' ? '/list-a-space' : '/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create the account.'));
      setSubmitting(false);
    }
  }

  if (loading) return <p className="page-status">Checking your session…</p>;
  if (user && !submitting) return <Navigate to="/dashboard" replace />;

  return (
    <section className="auth-page">
      <form className="auth-card stack-form" onSubmit={handleSubmit}>
        <p className="eyebrow">Join StageSpot</p>
        <h1>Create an account</h1>
        <fieldset className="role-picker">
          <legend>I am joining as</legend>
          <label className={form.role === 'ARTIST' ? 'role active' : 'role'}>
            <input type="radio" name="role" value="ARTIST" checked={form.role === 'ARTIST'} onChange={update} />
            <strong>Artist</strong>
            <span>Book rooms for rehearsals, shows, and exhibitions.</span>
          </label>
          <label className={form.role === 'HOST' ? 'role active' : 'role'}>
            <input type="radio" name="role" value="HOST" checked={form.role === 'HOST'} onChange={update} />
            <strong>Host</strong>
            <span>List a room and manage the reservations.</span>
          </label>
        </fieldset>
        <label>
          Name
          <input name="name" value={form.name} onChange={update} required minLength={2} autoComplete="name" />
        </label>
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" />
        </label>
        <label>
          Password
          <input name="password" type="password" value={form.password} onChange={update} required minLength={6} autoComplete="new-password" />
        </label>
        {error ? <p className="alert">{error}</p> : null}
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="fine-print">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </section>
  );
}
