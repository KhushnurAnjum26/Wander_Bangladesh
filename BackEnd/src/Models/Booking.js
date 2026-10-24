import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
  agency: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  travelDate: { type: Date, required: true },
  people: { type: Number, required: true, min: 1 },
  totalPrice: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], default: 'pending' },
  paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },

  traveller: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  partnerName: { type: String, default: "" }, // snapshot of the agency name
  reference: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  startDate: { type: String, required: true }, // YYYY-MM-DD
  endDate: { type: String, required: true },
  travelers: { type: Number, default: 1 },
  startPoint: { type: String, default: "" },
  interests: { type: [String], default: [] },
  divisions: { type: [String], default: [] },
  totalBdt: { type: Number, default: 0 },
  paidBdt: { type: Number, default: 0 }
}, { timestamps: true });


bookingSchema.index({ traveller: 1, startDate: -1 });

export default mongoose.model('Booking', bookingSchema);