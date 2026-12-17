import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import api, { errMsg } from '../api';
import { useAuth, useLive } from '../AuthContext';
import { AREAS, StatusBadge, Timeline, fmtDT, fmtDate } from '../components';

const COLORS = ['#f59e0b', '#0ea5e9', '#6366f1', '#14b8a6', '#9ca3af'];
const toForm = (e = {}) => ({
  monthlyKwh: e.monthlyKwh ?? '', monthlyBill: e.monthlyBill ?? '', floorArea: e.floorArea ?? '', employees: e.employees ?? '',
  ...Object.fromEntries(AREAS.map((k) => [k, e.breakdown?.[k] ?? ''])),
});
const localInput = (d) => { const t = new Date(d); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 16); };

export default function AuditDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [a, setA] = useState(null);
  const [auditors, setAuditors] = useState([]);
  const [assign, setAssign] = useState({ auditorId: '', scheduledDate: '' });
  const [energy, setEnergy] = useState(toForm());
  const [rep, setRep] = useState({ findings: '', recs: '' });
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const first = useRef(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/audits/${id}`);
      setA(data);
      if (first.current) { // only seed forms once so live updates never wipe what you're typing
        first.current = false;
        setEnergy(toForm(data.energyData));
        setAssign({ auditorId: data.auditor?._id || '', scheduledDate: localInput(data.scheduledDate || `${data.preferredDate.slice(0, 10)}T10:00`) });
      }
    } catch (e) { setErr(errMsg(e, 'Failed to load audit')); }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (user.role === 'admin') api.get('/users/auditors').then((r) => setAuditors(r.data)); }, [user.role]);
  useLive((d) => { if (d.id === id) load(); });

  const act = (fn, ok = 'Saved') => async (e) => {
    e?.preventDefault(); setErr(''); setMsg('');
    try { const { data } = await fn(); setA(data); setMsg(ok); } catch (x) { setErr(errMsg(x)); }
  };

  if (!a) return err ? <div className="alert">{err}</div> : <p>Loading…</p>;
  const open = ['requested', 'scheduled', 'in_progress'].includes(a.status);
  const isStaff = ['auditor', 'admin'].includes(user.role);
  const canCancel = (user.role === 'business' && ['requested', 'scheduled'].includes(a.status)) || (user.role === 'admin' && open);
  const setE = (k) => (e) => setEnergy({ ...energy, [k]: e.target.value });
  const energyPayload = () => ({ ...energy, breakdown: Object.fromEntries(AREAS.map((k) => [k, energy[k]])) });
  const share = AREAS.reduce((s, k) => s + (Number(energy[k]) || 0), 0);
  const pie = AREAS.map((k) => ({ name: k, value: a.energyData?.breakdown?.[k] || 0 })).filter((x) => x.value > 0);
  const an = a.analysis;

  return (
    <>
      <div className="row between noprint">
        <h2>{a.title} <StatusBadge status={a.status} /></h2>
        <div className="row">
          {a.status === 'scheduled' && isStaff && <button onClick={act(() => api.patch(`/audits/${id}/status`, { status: 'in_progress' }), 'Audit started')}>Start audit</button>}
          {canCancel && <button className="danger" onClick={() => window.confirm('Cancel this audit?') && act(() => api.patch(`/audits/${id}/status`, { status: 'cancelled' }), 'Audit cancelled')()}>Cancel audit</button>}
        </div>
      </div>
      {err && <div className="alert">{err}</div>}
      {msg && <div className="ok">{msg}</div>}

      <div className="grid2 top">
        <div className="card">
          <h3>Details</h3>
          <dl>
            <dt>Business</dt><dd>{a.business?.businessName || a.business?.name} <small>({a.business?.email}{a.business?.phone && `, ${a.business.phone}`})</small></dd>
            <dt>Facility</dt><dd>{a.facilityType} · {a.address}</dd>
            <dt>Preferred date</dt><dd>{fmtDate(a.preferredDate)}</dd>
            <dt>Scheduled</dt><dd>{fmtDT(a.scheduledDate)}</dd>
            <dt>Auditor</dt><dd>{a.auditor?.name || 'Not assigned yet'}</dd>
            {a.notes && <><dt>Notes</dt><dd>{a.notes}</dd></>}
          </dl>
        </div>
        <div className="card"><h3>Progress <small className="muted">(live)</small></h3><Timeline audit={a} /></div>
      </div>

      {user.role === 'admin' && ['requested', 'scheduled'].includes(a.status) && (
        <form className="card noprint" onSubmit={act(() => api.patch(`/audits/${id}/assign`, assign), 'Auditor assigned & audit scheduled')}>
          <h3>{a.status === 'requested' ? 'Assign auditor & schedule' : 'Reassign / reschedule'}</h3>
          <div className="grid2">
            <label>Auditor<select required value={assign.auditorId} onChange={(e) => setAssign({ ...assign, auditorId: e.target.value })}>
              <option value="">Select…</option>{auditors.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}</select></label>
            <label>Date & time<input type="datetime-local" required value={assign.scheduledDate} onChange={(e) => setAssign({ ...assign, scheduledDate: e.target.value })} /></label>
          </div>
          <button>Confirm schedule</button>
        </form>
      )}

      {open && (
        <form className="card noprint" onSubmit={act(() => api.put(`/audits/${id}/energy`, energyPayload()), 'Energy data saved')}>
          <h3>Energy data</h3>
          <div className="grid4">
            <label>Monthly kWh<input type="number" min="0" value={energy.monthlyKwh} onChange={setE('monthlyKwh')} /></label>
            <label>Monthly bill (₹)<input type="number" min="0" value={energy.monthlyBill} onChange={setE('monthlyBill')} /></label>
            <label>Floor area (m²)<input type="number" min="0" value={energy.floorArea} onChange={setE('floorArea')} /></label>
            <label>Employees<input type="number" min="0" value={energy.employees} onChange={setE('employees')} /></label>
          </div>
          <p className="muted">Share of consumption by use (%) — currently {share}%{share !== 100 && share > 0 && ' (should total 100)'}</p>
          <div className="grid5">{AREAS.map((k) => <label key={k}>{k}<input type="number" min="0" max="100" value={energy[k]} onChange={setE(k)} /></label>)}</div>
          <button>Save energy data</button>
        </form>
      )}

      {an && (
        <div className="card">
          <h3>Energy analysis <small className="muted">(indicative)</small></h3>
          <div className="tiles">
            <div className="tile"><b>{an.annualKwh}</b><span>kWh / year</span></div>
            {an.tariff && <div className="tile"><b>₹{an.tariff}</b><span>per kWh</span></div>}
            {an.intensity && <div className="tile"><b>{an.intensity}</b><span>kWh/m²/yr</span></div>}
            <div className="tile hl"><b>{an.estSavingPct}%</b><span>potential saving{an.estMonthlySavingCost ? ` (~₹${an.estMonthlySavingCost}/mo)` : ''}</span></div>
          </div>
          <div className="grid2 top">
            {pie.length > 0 && (
              <ResponsiveContainer width="100%" height={230}>
                <PieChart><Pie data={pie} dataKey="value" nameKey="name" outerRadius={80} label={(p) => `${p.value}%`}>
                  {pie.map((p) => <Cell key={p.name} fill={COLORS[AREAS.indexOf(p.name)]} />)}</Pie><Tooltip /><Legend /></PieChart>
              </ResponsiveContainer>
            )}
            <div>
              <h4>Suggested improvements</h4>
              {an.suggestions.length ? <ul>{an.suggestions.map((s) => <li key={s.area}><b>{s.area}</b> ({s.share}%): {s.text} <small>~{s.estSavingKwh} kWh/mo</small></li>)}</ul>
                : <p className="muted">No high-consumption areas flagged from the data entered.</p>}
            </div>
          </div>
        </div>
      )}

      {a.status === 'in_progress' && isStaff && (
        <form className="card noprint" onSubmit={act(() => api.post(`/audits/${id}/complete`, { findings: rep.findings, recommendations: rep.recs.split('\n') }), 'Audit completed')}>
          <h3>Submit audit report</h3>
          <label>Findings<textarea required rows={4} value={rep.findings} onChange={(e) => setRep({ ...rep, findings: e.target.value })} /></label>
          <label>Recommendations (one per line)<textarea rows={4} value={rep.recs} onChange={(e) => setRep({ ...rep, recs: e.target.value })} /></label>
          <button>Complete audit</button>
        </form>
      )}

      {a.status === 'completed' && (
        <div className="card report">
          <div className="row between"><h3>Final audit report</h3><button className="ghost noprint" onClick={() => window.print()}>🖨 Print / save PDF</button></div>
          <p><small>Completed {fmtDT(a.report?.completedAt)} by {a.auditor?.name}</small></p>
          <h4>Findings</h4><p className="pre">{a.report?.findings}</p>
          <h4>Auditor recommendations</h4>
          {a.report?.recommendations?.length ? <ol>{a.report.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ol> : <p className="muted">None recorded.</p>}
        </div>
      )}
    </>
  );
}
