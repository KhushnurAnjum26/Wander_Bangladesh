import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../Models/User.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD, MONGO_URI } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first');
  process.exit(1);
}

await mongoose.connect(MONGO_URI);

let admin = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
if (!admin) admin = new User({ name: 'Super Admin', email: ADMIN_EMAIL });

admin.password = ADMIN_PASSWORD; // re-hashed on save by the User model
admin.role = 'admin';
admin.isBlocked = false;
admin.isApproved = true;
await admin.save();

console.log(`Admin ready: ${ADMIN_EMAIL}`);
await mongoose.disconnect();