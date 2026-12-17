import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../api';
import { useAuth, useLive } from '../AuthContext';
import { LABEL, StatusBadge, fmtDate, fmtDT } from '../components';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [audits, setAudits] = useState([]);
  const [filter, setFilter] = useState('');
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    const [s, a] = await Promise.all([api.get('/audits/stats'), api.get('/audits', { params: filter ? { status: filter } : {} })]);
    setStats(s.data); setAudits(a.data);
  }, [filter]);
  useEffect(() => { load(); }, [load]);
  useLive((d) => { setToast(`“${d.title}” is now ${LABEL[d.status]}`); load(); setTimeout(() => setToast(''), 4000); });

  if (!stats) return <p>Loading…</p>;
  const chart = Object.entries(stats.byStatus).map(([k, v]) => ({ name: LABEL[k], count: v }));
  const open = stats.byStatus.requested + stats.byStatus.scheduled + stats.byStatus.in_progress;

  return (
    <>
      {toast && <div className="toast">🔔 {toast}</div>}
      <div className="row between">
        <h2>{user.role === 'admin' ? 'All audits' : user.role === 'auditor' ? 'My assigned audits' : 'My audits'}</h2>
        {user.role === 'business' && <Link className="btn" to="/new">+ Request audit</Link>}
      </div>

      <div className="tiles">
        <div className="tile"><b>{stats.total}</b><span>Total audits</span></div>
        <div className="tile"><b>{open}</b><span>Open</span></div>
        <div className="tile"><b>{stats.byStatus.completed}</b><span>Completed</span></div>
        <div className="tile"><b>{stats.estSavingKwh}</b><span>kWh/month est. savings identified</span></div>
      </div>

      <div className="card">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip />
            <Bar dataKey="count" fill="#16a34a" radius={[4, 4, 0, 0]} /></BarChart>
        </ResponsiveContainer>
      </div>

      <div className="row">
        <label className="inline">Filter&nbsp;
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>

      <div className="card tablewrap">
        <table>
          <thead><tr><th>Audit</th>{user.role !== 'business' && <th>Business</th>}<th>Auditor</th><th>Preferred</th><th>Scheduled</th><th>Status</th></tr></thead>
          <tbody>
            {audits.map((a) => (
              <tr key={a._id}>
                <td><Link to={`/audits/${a._id}`}>{a.title}</Link><br /><small>{a.facilityType}</small></td>
                {user.role !== 'business' && <td>{a.business?.businessName || a.business?.name}</td>}
                <td>{a.auditor?.name || <em className="muted">Unassigned</em>}</td>
                <td>{fmtDate(a.preferredDate)}</td>
                <td>{fmtDT(a.scheduledDate)}</td>
                <td><StatusBadge status={a.status} /></td>
              </tr>
            ))}
            {!audits.length && <tr><td colSpan={6} className="muted">No audits yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
