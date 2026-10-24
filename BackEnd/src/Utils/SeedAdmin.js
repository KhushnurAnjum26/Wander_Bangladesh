import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../Models/User.js';

await mongoose.connect(process.env.MONGO_URI);

const email = 'admin@wanderbd.com';
const exists = await User.findOne({ email });
if (exists) {
  exists.role = 'admin';
  await exists.save();
  console.log('Existing user promoted to admin');
} else {
  await User.create({ name: 'Super Admin', email, password: 'Admin@123', role: 'admin' });
  console.log('Admin created → admin@wanderbd.com / Admin@123');
}
await mongoose.disconnect();