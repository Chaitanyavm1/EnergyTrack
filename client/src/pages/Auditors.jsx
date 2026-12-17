import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';

export default function Auditors() {
  const [list, setList] = useState([]);
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const load = () => api.get('/users/auditors').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const add = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.post('/users/auditors', f); setF({ name: '', email: '', phone: '', password: '' }); load(); } catch (x) { setErr(errMsg(x)); }
  };
  return (
    <div className="grid2 top">
      <div className="card">
        <h2>Add auditor</h2>
        {err && <div className="alert">{err}</div>}
        <form onSubmit={add}>
          <label>Name<input required value={f.name} onChange={set('name')} /></label>
          <label>Email<input type="email" required value={f.email} onChange={set('email')} /></label>
          <label>Phone<input value={f.phone} onChange={set('phone')} /></label>
          <label>Temporary password<input type="password" minLength={6} required value={f.password} onChange={set('password')} /></label>
          <button>Create auditor</button>
        </form>
      </div>
      <div className="card">
        <h2>Auditors ({list.length})</h2>
        <ul className="plain">{list.map((a) => <li key={a._id}><b>{a.name}</b><br /><small>{a.email} {a.phone && `· ${a.phone}`}</small></li>)}</ul>
      </div>
    </div>
  );
}
