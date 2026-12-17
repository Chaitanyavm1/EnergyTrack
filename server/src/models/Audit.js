import mongoose from 'mongoose';
const { Schema } = mongoose;
export const STATUSES = ['requested', 'scheduled', 'in_progress', 'completed', 'cancelled'];

const history = new Schema({
  status: String,
  by: { type: Schema.Types.ObjectId, ref: 'User' },
  note: String,
  at: { type: Date, default: Date.now },
}, { _id: false });

const auditSchema = new Schema({
  business: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  auditor: { type: Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: [true, 'Title is required'], trim: true },
  facilityType: { type: String, required: [true, 'Facility type is required'] },
  address: { type: String, required: [true, 'Address is required'], trim: true },
  preferredDate: { type: Date, required: [true, 'Preferred date is required'] },
  scheduledDate: Date,
  notes: String,
  status: { type: String, enum: STATUSES, default: 'requested' },
  statusHistory: [history],
  energyData: {
    monthlyKwh: Number, monthlyBill: Number, floorArea: Number, employees: Number,
    breakdown: { lighting: Number, cooling: Number, refrigeration: Number, computing: Number, other: Number },
  },
  report: { findings: String, recommendations: [String], completedAt: Date },
}, { timestamps: true });

export default mongoose.model('Audit', auditSchema);
