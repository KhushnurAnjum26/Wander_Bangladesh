import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, // who receives it
  type: { type: String, enum: ['booking', 'payment', 'message', 'review', 'system'], default: 'system' },
  title: { type: String, required: true, trim: true },
  message: { type: String, trim: true },
  link: String, // page to open when clicked, e.g. '/agency/bookings'
  isRead: { type: Boolean, default: false },
  readAt: Date,
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
