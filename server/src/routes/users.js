import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect, requireRole } from '../middleware/auth.js';

const r = Router();
r.use(protect, requireRole('admin'));

r.get('/auditors', async (req, res) => res.json(await User.find({ role: 'auditor' }).sort('name')));

r.post('/auditors', async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const u = await User.create({ name, email, phone, role: 'auditor', password: await bcrypt.hash(password, 10) });
  res.status(201).json({ _id: u._id, name: u.name, email: u.email, phone: u.phone });
});
export default r;
