import { Router } from 'express';
import Audit from '../models/Audit.js';
import User from '../models/User.js';
import { protect, requireRole } from '../middleware/auth.js';
import { analyse } from '../utils/analysis.js';
import { notify } from '../utils/notify.js';

const r = Router();
r.use(protect);

const POP = [
  { path: 'business', select: 'name businessName email phone' },
  { path: 'auditor', select: 'name email' },
  { path: 'statusHistory.by', select: 'name role' },
];
const view = (a) => ({ ...a.toObject(), analysis: analyse(a.energyData) });
const scope = (u) => (u.role === 'business' ? { business: u.id } : u.role === 'auditor' ? { auditor: u.id } : {});

const num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) || Number(v) < 0 ? undefined : Number(v));
function cleanEnergy(b = {}) {
  const bd = b.breakdown || {};
  return {
    monthlyKwh: num(b.monthlyKwh), monthlyBill: num(b.monthlyBill), floorArea: num(b.floorArea), employees: num(b.employees),
    breakdown: Object.fromEntries(['lighting', 'cooling', 'refrigeration', 'computing', 'other'].map((k) => [k, num(bd[k])])),
  };
}

async function load(req, res) {
  let a = null;
  try { a = await Audit.findById(req.params.id); } catch { /* bad id */ }
  if (!a) { res.status(404).json({ message: 'Audit not found' }); return null; }
  const { id, role } = req.user;
  const ok = role === 'admin' || (role === 'business' && String(a.business) === id) || (role === 'auditor' && String(a.auditor) === id);
  if (!ok) { res.status(403).json({ message: 'Forbidden' }); return null; }
  return a;
}
async function save(req, res, a, code = 200) {
  await a.save();
  await a.populate(POP);
  notify(req.app.get('io'), a);
  res.status(code).json(view(a));
}
function move(a, req, status, note) {
  a.status = status;
  a.statusHistory.push({ status, by: req.user.id, note });
}

// Dashboard numbers
r.get('/stats', async (req, res) => {
  const audits = await Audit.find(scope(req.user));
  const byStatus = { requested: 0, scheduled: 0, in_progress: 0, completed: 0, cancelled: 0 };
  let estSavingKwh = 0;
  for (const a of audits) {
    byStatus[a.status]++;
    if (a.status === 'completed') estSavingKwh += analyse(a.energyData)?.estMonthlySavingKwh || 0;
  }
  res.json({ total: audits.length, byStatus, estSavingKwh: Math.round(estSavingKwh) });
});

r.get('/', async (req, res) => {
  const f = scope(req.user);
  if (req.query.status) f.status = req.query.status;
  res.json(await Audit.find(f).sort('-createdAt').populate(POP.slice(0, 2)));
});

r.get('/:id', async (req, res) => {
  const a = await load(req, res); if (!a) return;
  await a.populate(POP);
  res.json(view(a));
});

// Business: request an audit
r.post('/', requireRole('business'), async (req, res) => {
  const { title, facilityType, address, preferredDate, notes } = req.body;
  const a = new Audit({
    business: req.user.id, title, facilityType, address, preferredDate, notes,
    energyData: cleanEnergy(req.body.energyData), status: 'requested',
    statusHistory: [{ status: 'requested', by: req.user.id, note: 'Audit requested' }],
  });
  await save(req, res, a, 201);
});

// Admin: assign auditor + confirm schedule (also reschedule / reassign)
r.patch('/:id/assign', requireRole('admin'), async (req, res) => {
  const a = await load(req, res); if (!a) return;
  if (!['requested', 'scheduled'].includes(a.status)) return res.status(400).json({ message: `Cannot assign an audit that is ${a.status}` });
  const { auditorId, scheduledDate, note } = req.body;
  const auditor = auditorId && (await User.findOne({ _id: auditorId, role: 'auditor' }).catch(() => null));
  if (!auditor) return res.status(400).json({ message: 'Choose a valid auditor' });
  if (!scheduledDate || isNaN(new Date(scheduledDate))) return res.status(400).json({ message: 'Choose a schedule date and time' });
  a.auditor = auditor._id;
  a.scheduledDate = scheduledDate;
  move(a, req, 'scheduled', note || `Assigned to ${auditor.name}`);
  await save(req, res, a);
});

// Auditor/Admin: start audit. Business/Admin: cancel.
r.patch('/:id/status', async (req, res) => {
  const a = await load(req, res); if (!a) return;
  const { status, note } = req.body;
  const { role } = req.user;
  if (status === 'in_progress' && ['auditor', 'admin'].includes(role) && a.status === 'scheduled') {
    move(a, req, 'in_progress', note || 'Audit started on site');
  } else if (status === 'cancelled' && role !== 'auditor' &&
    (['requested', 'scheduled'].includes(a.status) || (role === 'admin' && a.status === 'in_progress'))) {
    move(a, req, 'cancelled', note || 'Audit cancelled');
  } else {
    return res.status(400).json({ message: `Invalid status change (${a.status} → ${status}) for your role` });
  }
  await save(req, res, a);
});

// Business/Auditor/Admin: energy data while audit is open
r.put('/:id/energy', async (req, res) => {
  const a = await load(req, res); if (!a) return;
  if (['completed', 'cancelled'].includes(a.status)) return res.status(400).json({ message: 'Audit is closed' });
  a.energyData = cleanEnergy(req.body);
  await save(req, res, a);
});

// Auditor/Admin: submit findings and complete
r.post('/:id/complete', requireRole('auditor', 'admin'), async (req, res) => {
  const a = await load(req, res); if (!a) return;
  if (a.status !== 'in_progress') return res.status(400).json({ message: 'Start the audit before completing it' });
  const findings = (req.body.findings || '').trim();
  if (!findings) return res.status(400).json({ message: 'Findings are required' });
  const recs = (req.body.recommendations || []).map((s) => String(s).trim()).filter(Boolean);
  a.report = { findings, recommendations: recs, completedAt: new Date() };
  move(a, req, 'completed', 'Report submitted');
  await save(req, res, a);
});

export default r;
