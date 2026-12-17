import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export const LABEL = { requested: 'Requested', scheduled: 'Scheduled', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled' };
export const FACILITIES = ['Retail shop', 'Restaurant / Café', 'Office', 'Small manufacturing', 'Cold storage', 'Other'];
export const AREAS = ['lighting', 'cooling', 'refrigeration', 'computing', 'other'];
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');
export const fmtDT = (d) => (d ? new Date(d).toLocaleString() : '—');

export const StatusBadge = ({ status }) => <span className={`badge ${status}`}>{LABEL[status]}</span>;

export function Nav() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="nav noprint">
      <Link to="/" className="brand">⚡ EnergyTrack</Link>
      <nav>
        <Link to="/">Dashboard</Link>
        {user.role === 'business' && <Link to="/new">Request audit</Link>}
        {user.role === 'admin' && <Link to="/auditors">Auditors</Link>}
        <span className="who">{user.name} · <em>{user.role}</em></span>
        <button className="ghost" onClick={() => { logout(); nav('/login'); }}>Log out</button>
      </nav>
    </header>
  );
}

export function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <><Nav /><main className="container">{children}</main></>;
}

const STEPS = ['requested', 'scheduled', 'in_progress', 'completed'];
export function Timeline({ audit }) {
  const idx = STEPS.indexOf(audit.status);
  return (
    <>
      <ol className="steps">
        {STEPS.map((s, i) => <li key={s} className={i <= idx ? 'done' : ''}>{LABEL[s]}</li>)}
      </ol>
      {audit.status === 'cancelled' && <div className="alert">This audit was cancelled.</div>}
      <ul className="history">
        {[...audit.statusHistory].reverse().map((h, i) => (
          <li key={i}><StatusBadge status={h.status} /> <span>{h.note}</span>
            <small>{h.by?.name} · {fmtDT(h.at)}</small></li>
        ))}
      </ul>
    </>
  );
}
