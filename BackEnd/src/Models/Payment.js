import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  transactionId: { type: String, unique: true, required: true },
  method: String,
  status: { type: String, enum: ['initiated', 'success', 'failed', 'refunded'], default: 'initiated' },
}, { timestamps: true });

export default mongoose.model('Payment', paymentSchema);