import mongoose from 'mongoose';

// A cash-out request: the agency asks to move earned money to one of its payment methods.
// "pending" money is reserved (it can't be cashed out twice); an admin marks it paid or rejected.
const payoutSchema = new mongoose.Schema({
  agency: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reference: { type: String, required: true, unique: true }, // PO-XXXXXX
  amount: { type: Number, required: true, min: 1 },          // taken from the agency balance
  fee: { type: Number, default: 0, min: 0 },
  netAmount: { type: Number, required: true, min: 0 },       // amount - fee: what arrives
  // a snapshot, so the history stays correct even if the method is deleted later
  method: { type: mongoose.Schema.Types.ObjectId, ref: 'PayoutAccount' },
  methodLabel: { type: String, default: '' },
  methodLast4: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'processing', 'paid', 'rejected'], default: 'pending' },
  note: { type: String, default: '' },
  processedAt: Date,
}, { timestamps: true });

payoutSchema.index({ agency: 1, createdAt: -1 });

export default mongoose.model('Payout', payoutSchema);
export const Payout = mongoose.models.Payout;
