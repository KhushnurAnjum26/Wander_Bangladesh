// Loads BackEnd/src/Data/divisions.json into MongoDB (replaces all divisions).
// Run ExportDivisions.js first whenever the frontend data files change.
import 'dotenv/config';
import dns from 'node:dns';
import fs from 'node:fs';
import mongoose from 'mongoose';
import Division from '../Models/Division.js';

dns.setServers(['8.8.8.8', '1.1.1.1']); // avoids ISP DNS timeouts with mongodb+srv

const divisions = JSON.parse(fs.readFileSync(new URL('../Data/divisions.json', import.meta.url), 'utf8'));

await mongoose.connect(process.env.MONGO_URI);
await Division.deleteMany();
await Division.insertMany(divisions); // validates every division against the schema
console.log(`Seeded ${divisions.length} divisions: ${divisions.map((d) => `${d.id}${d.isPublished ? '' : ' (hidden)'}`).join(', ')}`);
await mongoose.disconnect();
