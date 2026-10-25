import mongoose from 'mongoose';

const toDateStr = (d) => (d ? new Date(d).toISOString().slice(0, 10) : undefined); // Date -> 'YYYY-MM-DD'

const bookingSchema = new mongoose.Schema({
  // Who booked — "user" (our code) and "traveller" (teammate's code) are kept in sync
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  traveller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

  // What and with whom (set by our package bookings; optional for teammate's planned journeys)
  package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package' },
  agency: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  partnerName: { type: String, default: '' }, // snapshot of the agency name

  reference: { type: String, required: true, unique: true },
  title: { type: String, default: 'Tour package' },

  // Dates — "travelDate" (Date, ours) and "startDate"/"endDate" ('YYYY-MM-DD', teammate's) are kept in sync
  travelDate: { type: Date, required: true },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },

  // People — "people" (ours) and "travelers" (teammate's)
  people: { type: Number, min: 1, default: 1 },
  travelers: { type: Number, min: 1, default: 1 },

  // Money — "totalPrice" (ours) and "totalBdt" (teammate's)
  totalPrice: { type: Number, default: 0 },
  totalBdt: { type: Number, default: 0 },
  paidBdt: { type: Number, default: 0 },

  startPoint: { type: String, default: '' },
  interests: { type: [String], default: [] },
  divisions: { type: [String], default: [] },

  // Our statuses (lowercase) + teammate's statuses (capitalised)
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed', 'Planning', 'Confirmed', 'Completed', 'Cancelled'],
    default: 'pending',
  },
  paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
}, { timestamps: true });

// Fill in whichever twin field is missing, before validation runs
bookingSchema.pre('validate', function () {
  if (!this.user && this.traveller) this.user = this.traveller;
  if (!this.traveller && this.user) this.traveller = this.user;

  if (!this.travelDate && this.startDate) this.travelDate = new Date(this.startDate);
  if (!this.startDate && this.travelDate) this.startDate = toDateStr(this.travelDate);
  if (!this.endDate) this.endDate = this.startDate;

  if (this.isNew && this.people === 1 && this.travelers > 1) this.people = this.travelers;
  if (this.isNew && this.travelers === 1 && this.people > 1) this.travelers = this.people;

  if (!this.totalPrice && this.totalBdt) this.totalPrice = this.totalBdt;
  if (!this.totalBdt && this.totalPrice) this.totalBdt = this.totalPrice;
  if (this.paymentStatus === 'paid' && !this.paidBdt) this.paidBdt = this.totalPrice;

  if (!this.reference) this.reference = `BK-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;
});

bookingSchema.index({ traveller: 1, startDate: -1 });

export default mongoose.model('Booking', bookingSchema);
export const Booking = mongoose.models.Booking;