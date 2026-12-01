import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const HOME_BY_ROLE = { admin: '/admin', sales: '/my-products', user: '/' };

function useDone() {
  const nav = useNavigate();
  const loc = useLocation();
  return (user) => nav(loc.state?.from || HOME_BY_ROLE[user.role] || '/', { replace: true });
}

export function Login() {
  const { login } = useAuth();
  const done = useDone();
  const [f, setF] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { done(await login(f.email, f.password)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const fill = (email, password) => setF({ email, password });

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>Welcome back</h2>
      <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label>Password<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      {error && <p className="error">{error}</p>}
      <button className="btn block" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
      <p className="muted">No account? <Link to="/register">Sign up</Link></p>
      <details className="demo">
        <summary>Demo accounts</summary>
        <div className="row gap wrap">
          <button type="button" className="btn small ghost" onClick={() => fill('admin@example.com', 'Admin@123')}>Admin</button>
          <button type="button" className="btn small ghost" onClick={() => fill('sales@example.com', 'Sales@123')}>Sales Person</button>
          <button type="button" className="btn small ghost" onClick={() => fill('user@example.com', 'User@123')}>User</button>
        </div>
      </details>
    </form>
  );
}

export function Register() {
  const { register } = useAuth();
  const done = useDone();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { done(await register(f.name, f.email, f.password)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>Create account</h2>
      <label>Name<input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label>Password<input type="password" required minLength={6} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      {error && <p className="error">{error}</p>}
      <button className="btn block" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      <p className="muted">Already registered? <Link to="/login">Login</Link></p>
    </form>
  );
}
