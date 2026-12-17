import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const save = (d) => { localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); setUser(d.user); };
  const login = async (email, password) => save((await api.post('/auth/login', { email, password })).data);
  const register = async (body) => save((await api.post('/auth/register', body)).data);
  const logout = () => { localStorage.clear(); setUser(null); };
  return <Ctx.Provider value={{ user, login, register, logout }}>{children}</Ctx.Provider>;
}

// Subscribe to real-time audit updates pushed by the server (Socket.IO).
export function useLive(onUpdate) {
  const { user } = useAuth();
  const cb = useRef(onUpdate);
  cb.current = onUpdate;
  useEffect(() => {
    if (!user) return;
    const s = io('/', { auth: { token: localStorage.getItem('token') } });
    s.on('audit:update', (d) => cb.current(d));
    return () => s.disconnect();
  }, [user]);
}
