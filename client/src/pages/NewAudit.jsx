import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { FACILITIES } from '../components';

export default function NewAudit() {
  const nav = useNavigate();
  const [f, setF] = useState({ title: '', facilityType: FACILITIES[0], address: '', preferredDate: '', notes: '', monthlyKwh: '', monthlyBill: '', floorArea: '', employees: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const { monthlyKwh, monthlyBill, floorArea, employees, ...rest } = f;
    try {
      const { data } = await api.post('/audits', { ...rest, energyData: { monthlyKwh, monthlyBill, floorArea, employees } });
      nav(`/audits/${data._id}`);
    } catch (x) { setErr(errMsg(x)); }
  };
  return (
    <div className="card narrow">
      <h2>Request an energy audit</h2>
      {err && <div className="alert">{err}</div>}
      <form onSubmit={submit}>
        <label>Audit title<input required value={f.title} onChange={set('title')} placeholder="e.g. Main shop audit" /></label>
        <label>Facility type<select value={f.facilityType} onChange={set('facilityType')}>{FACILITIES.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Site address<input required value={f.address} onChange={set('address')} /></label>
        <label>Preferred date<input type="date" required min={new Date().toISOString().slice(0, 10)} value={f.preferredDate} onChange={set('preferredDate')} /></label>
        <label>Notes for the auditor<textarea rows={3} value={f.notes} onChange={set('notes')} /></label>
        <h3>Basic energy information <small className="muted">(optional, can be added later)</small></h3>
        <div className="grid2">
          <label>Monthly consumption (kWh)<input type="number" min="0" value={f.monthlyKwh} onChange={set('monthlyKwh')} /></label>
          <label>Monthly bill (₹)<input type="number" min="0" value={f.monthlyBill} onChange={set('monthlyBill')} /></label>
          <label>Floor area (m²)<input type="number" min="0" value={f.floorArea} onChange={set('floorArea')} /></label>
          <label>Employees<input type="number" min="0" value={f.employees} onChange={set('employees')} /></label>
        </div>
        <button>Submit request</button>
      </form>
    </div>
  );
}
