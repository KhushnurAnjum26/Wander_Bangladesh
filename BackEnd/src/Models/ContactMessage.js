import mongoose from 'mongoose';

// A message sent from the public Contact page.
const contactMessageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
  subject: { type: String, trim: true, maxlength: 200, default: '' },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // set when the sender was logged in
  status: { type: String, enum: ['new', 'read', 'replied'], default: 'new' },
  adminNote: { type: String, default: '' },
}, { timestamps: true });

contactMessageSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('ContactMessage', contactMessageSchema);
