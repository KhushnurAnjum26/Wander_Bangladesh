import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../Models/User.js';

await mongoose.connect(process.env.MONGO_URI);

const email = 'admin@wanderbd.com';
let admin = await User.findOne({ email });
if (!admin) admin = new User({ name: 'Super Admin', email });

admin.password = 'Admin@123';   // re-hashed on save
admin.role = 'admin';
admin.isBlocked = false;
admin.isApproved = true;
await admin.save();

console.log('Admin ready → admin@wanderbd.com / Admin@123');
await mongoose.disconnect();