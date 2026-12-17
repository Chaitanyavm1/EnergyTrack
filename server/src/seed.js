import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';
import Audit from './models/Audit.js';

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/enertrack');
await Promise.all([User.deleteMany({}), Audit.deleteMany({})]);
const h = (p) => bcrypt.hashSync(p, 10);
const [admin, auditor, , biz] = await User.create([
  { name: 'Admin', email: 'admin@enertrack.com', password: h('admin123'), role: 'admin' },
  { name: 'Asha Rao', email: 'auditor@enertrack.com', password: h('auditor123'), role: 'auditor', phone: '9000000001' },
  { name: 'Vikram Shah', email: 'auditor2@enertrack.com', password: h('auditor123'), role: 'auditor' },
  { name: 'Meera Nair', email: 'business@enertrack.com', password: h('business123'), role: 'business', businessName: 'Meera Bakery & Café' },
]);
await Audit.create({
  business: biz._id, title: 'Café main outlet audit', facilityType: 'Restaurant / Café', address: '12 MG Road, Bengaluru',
  preferredDate: new Date(Date.now() + 5 * 864e5),
  energyData: { monthlyKwh: 2400, monthlyBill: 21600, floorArea: 90, employees: 8,
    breakdown: { lighting: 20, cooling: 35, refrigeration: 30, computing: 5, other: 10 } },
  statusHistory: [{ status: 'requested', by: biz._id, note: 'Audit requested' }],
});
console.log('Seeded. Logins: admin@enertrack.com/admin123 · auditor@enertrack.com/auditor123 · business@enertrack.com/business123');
await mongoose.disconnect();


