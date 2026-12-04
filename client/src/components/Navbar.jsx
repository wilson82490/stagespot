import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  function close() {
    setOpen(false);
  }

  function handleLogout() {
    logout();
    close();
    navigate('/');
  }

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark" aria-hidden />
          StageSpot
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={open ? 'nav-links open' : 'nav-links'}>
          <NavLink to="/" end onClick={close}>
            Explore
          </NavLink>

          {!loading && user ? <NavLink to="/dashboard" onClick={close}>Dashboard</NavLink> : null}

          {!loading && user?.role === 'HOST' ? (
            <NavLink to="/list-a-space" onClick={close}>
              List a space
            </NavLink>
          ) : null}

          {!loading && !user ? (
            <>
              <NavLink to="/login" onClick={close}>
                Log in
              </NavLink>
              <Link to="/register" className="btn btn-primary nav-cta" onClick={close}>
                Create account
              </Link>
            </>
          ) : null}

          {!loading && user ? (
            <div className="nav-user">
              <span>
                {user.name}
                <small>{user.role === 'HOST' ? 'Host' : 'Artist'}</small>
              </span>
              <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                Log out
              </button>
            </div>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
