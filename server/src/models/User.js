import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true },
  email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['business', 'auditor', 'admin'], default: 'business' },
  businessName: { type: String, trim: true },
  phone: { type: String, trim: true },
}, { timestamps: true });
export default mongoose.model('User', userSchema);
