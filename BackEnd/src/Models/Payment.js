import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },

  // Who paid — "user" (SSLCommerz/admin code) and "traveller" (teammate's code) are kept in sync
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  traveller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // Transaction ID — "transactionId" and "reference" are kept in sync
  transactionId: { type: String, unique: true, required: true },
  reference: { type: String, unique: true, required: true },

  title: { type: String, default: 'Tour package payment' },
  type: { type: String, enum: ['payment', 'refund', 'credit'], default: 'payment' },
  amount: { type: Number, required: true },

  // SSLCommerz statuses + teammate's statuses
  status: {
    type: String,
    enum: ['initiated', 'success', 'failed', 'refunded', 'Completed', 'Pending', 'Failed', 'Refunded'],
    // teammate's records (created with "reference" only) default to "Completed", gateway payments to "initiated"
    default: function () { return this.reference && !this.transactionId ? 'Completed' : 'initiated'; },
  },
  method: String,
  methodLabel: { type: String, default: '' },

  // Refunds (admin dashboard)
  bankTranId: String,
  refundRefId: String,
  refundNote: String,
  refundedAt: Date,
}, { timestamps: true });

// Fill in whichever twin field is missing, before validation runs
paymentSchema.pre('validate', function () {
  if (!this.user && this.traveller) this.user = this.traveller;
  if (!this.traveller && this.user) this.traveller = this.user;
  if (!this.transactionId && this.reference) this.transactionId = this.reference;
  if (!this.reference && this.transactionId) this.reference = this.transactionId;
});

paymentSchema.index({ traveller: 1, createdAt: -1 });

export default mongoose.model('Payment', paymentSchema);
export const Payment = mongoose.models.Payment;