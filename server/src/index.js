import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import auditRoutes from './routes/audits.js';

const app = express();
const server = http.createServer(app);
const origin = process.env.CLIENT_URL || 'http://localhost:5173';

// Real-time layer: each user joins a private room; admins share one more.
const io = new Server(server, { cors: { origin } });
io.use((socket, next) => {
  try { socket.user = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET); next(); }
  catch { next(new Error('unauthorized')); }
});
io.on('connection', (s) => {
  s.join(`user:${s.user.id}`);
  if (s.user.role === 'admin') s.join('admins');
});
app.set('io', io);

app.use(cors({ origin }));
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/audits', auditRoutes);

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.code === 11000) return res.status(409).json({ message: 'Email already registered' });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/enertrack');
const port = process.env.PORT || 5000;
server.listen(port, () => console.log(`EnerTrack API on http://localhost:${port}`));


