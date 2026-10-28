import mongoose from 'mongoose';

// Where an agency wants its cash-outs sent (a bank account or a card).
// Never store full card/account numbers or CVC: only the name and the last 4 digits.
// (Agency-only model: it does not touch the traveller's PaymentMethod model.)
const payoutAccountSchema = new mongoose.Schema({
  agency: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['card', 'bank'], required: true },
  label: { type: String, required: true },   // "Bank of Dhaka", "Visa"
  last4: { type: String, required: true },
  holder: { type: String, default: '' },
  expMonth: Number,                          // cards only
  expYear: Number,
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model('PayoutAccount', payoutAccountSchema);
export const PayoutAccount = mongoose.models.PayoutAccount;
