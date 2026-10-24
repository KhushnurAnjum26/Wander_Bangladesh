import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  transactionId: { type: String, unique: true, required: true },
  bankTranId: String,          // from SSLCommerz, needed for refunds
  method: String,
  status: { type: String, enum: ['initiated', 'success', 'failed', 'refunded'], default: 'initiated' },
  refundRefId: String,
  refundNote: String,
  refundedAt: Date,
}, { timestamps: true });

export default mongoose.model('Payment', paymentSchema);
