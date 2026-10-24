import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  traveller: { type: Schema.Types.ObjectId, ref: "User", required: true },
  reference: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  type: { type: String, enum: ["payment", "refund", "credit"], required: true },
  status: { type: String, default: "Completed" },
  methodLabel: { type: String, default: "" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  transactionId: { type: String, unique: true, required: true },
  method: String,
  status: { type: String, enum: ['initiated', 'success', 'failed', 'refunded'], default: 'initiated' },
}, { timestamps: true });


paymentSchema.index({ traveller: 1, createdAt: -1 });

export default mongoose.model('Payment', paymentSchema);