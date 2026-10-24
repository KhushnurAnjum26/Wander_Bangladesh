import 'dotenv/config';
import mongoose from 'mongoose';
import Division from '../Models/Division.js';
import { divisions } from '../../../FrontEnd/src/data/bangladesh.js';

await mongoose.connect(process.env.MONGO_URI);
await Division.deleteMany();
await Division.insertMany(divisions);
console.log(`Seeded ${divisions.length} divisions`);
await mongoose.disconnect();