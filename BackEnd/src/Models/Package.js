import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: String,
  division: { type: String, required: true, lowercase: true }, // 'dhaka', 'sylhet'...
  price: { type: Number, required: true, min: 0 },
  durationDays: { type: Number, required: true, min: 1 },
  maxPeople: { type: Number, default: 20 },
  images: [String],
  category: { type: String, enum: ['adventure', 'cultural', 'nature', 'water', 'wellness'] },
  agency: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true },          // admin switch: false = hidden by admin
  status: { type: String, enum: ['draft', 'published', 'paused'], default: 'published' }, // agency switch
  availableDates: [Date],
  rating: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model('Package', packageSchema);