import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { errMsg } from '../api';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { await login(f.email, f.password); nav('/'); } catch (x) { setErr(errMsg(x, 'Login failed')); }
  };
  return (
    <div className="auth card">
      <h1>⚡ EnergyTrack</h1>
      <p className="muted">Energy audit management for small businesses</p>
      {err && <div className="alert">{err}</div>}
      <form onSubmit={submit}>
        <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>Password<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <button>Log in</button>
      </form>
      <p className="muted">New business? <Link to="/register">Create an account</Link></p>
    </div>
  );
}
