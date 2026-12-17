import { Navigate, Route, Routes } from 'react-router-dom';
import { Protected } from './components.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewAudit from './pages/NewAudit.jsx';
import AuditDetail from './pages/AuditDetail.jsx';
import Auditors from './pages/Auditors.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route path="/new" element={<Protected roles={['business']}><NewAudit /></Protected>} />
      <Route path="/audits/:id" element={<Protected><AuditDetail /></Protected>} />
      <Route path="/auditors" element={<Protected roles={['admin']}><Auditors /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
