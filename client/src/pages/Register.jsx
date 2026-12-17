import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { errMsg } from '../api';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', businessName: '', phone: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    try { await register(f); nav('/'); } catch (x) { setErr(errMsg(x, 'Registration failed')); }
  };
  return (
    <div className="auth card">
      <h1>Register your business</h1>
      {err && <div className="alert">{err}</div>}
      <form onSubmit={submit}>
        <label>Your name<input required value={f.name} onChange={set('name')} /></label>
        <label>Business name<input required value={f.businessName} onChange={set('businessName')} /></label>
        <label>Phone<input value={f.phone} onChange={set('phone')} /></label>
        <label>Email<input type="email" required value={f.email} onChange={set('email')} /></label>
        <label>Password (min 6)<input type="password" required minLength={6} value={f.password} onChange={set('password')} /></label>
        <button>Create account</button>
      </form>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </div>
  );
}
