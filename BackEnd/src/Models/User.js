import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Must be defined BEFORE userSchema uses it
const preferencesSchema = new mongoose.Schema(
  {
    interests: { type: [String], default: [] },
    pace: { type: String, default: 'Balanced' },
    stay: { type: String, default: 'Boutique lodges' },
    groupSize: { type: String, default: 'Couple' },
    budget: { type: String, default: 'Comfort' },
    notifications: { type: Boolean, default: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['traveller', 'agency', 'admin'], default: 'traveller' },
    isApproved: { type: Boolean, default: true },
    isBlocked: { type: Boolean, default: false },

    // Traveller profile (teammate)
    phone: { type: String, default: '' },
    country: { type: String, default: '' },
    city: { type: String, default: '' },
    credits: { type: Number, default: 0, min: 0 }, // travel wallet, whole BDT
    preferences: { type: preferencesSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};
userSchema.methods.comparePassword = userSchema.methods.matchPassword; // alias, in case teammate's code uses this name

export default mongoose.model('User', userSchema);
export const User = mongoose.models.User;