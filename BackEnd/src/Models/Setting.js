import mongoose from 'mongoose';

// Platform settings editable from the admin dashboard (one document per key)
const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

export default mongoose.model('Setting', settingSchema);
export const Setting = mongoose.models.Setting;
