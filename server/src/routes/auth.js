import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect, sign } from '../middleware/auth.js';

const r = Router();
const out = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, businessName: u.businessName });

r.post('/register', async (req, res) => {
  const { name, email, password, businessName, phone } = req.body;
  if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const user = await User.create({ name, email, businessName, phone, role: 'business', password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user), user: out(user) });
});

r.post('/login', async (req, res) => {
  const user = await User.findOne({ email: (req.body.email || '').toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(req.body.password || '', user.password)))
    return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ token: sign(user), user: out(user) });
});

r.get('/me', protect, async (req, res) => {
  const user = await User.findById(req.user.id);
  user ? res.json(out(user)) : res.status(404).json({ message: 'User not found' });
});
export default r;
