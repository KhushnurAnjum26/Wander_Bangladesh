import mongoose from 'mongoose';

const agencySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  companyName: { type: String, required: true },
  licenseNumber: String,
  phone: String,
  address: String,
  division: String,
  documents: [String],
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  rejectionReason: String,
}, { timestamps: true });

export default mongoose.model('Agency', agencySchema);