import mongoose from 'mongoose';

// Small key/value store for site-wide settings (e.g. key: 'contact').
const siteSettingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

export default mongoose.model('SiteSetting', siteSettingSchema);
