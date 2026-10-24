import mongoose from 'mongoose';

const touristSpotSchema = new mongoose.Schema({
  name: String,
  description: String,
  image: String,
  type: { type: String, enum: ['nature', 'cultural', 'historical', 'adventure', 'wellness'] },
  mapX: Number,
  mapY: Number,
}, { _id: false });

const divisionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, lowercase: true }, // 'dhaka', 'sylhet'...
  name: { type: String, required: true },
  description: String,
  image: String,
  touristSpots: [touristSpotSchema],
}, { timestamps: true, strict: false }); // strict:false keeps any extra fields from bangladesh.js

export default mongoose.model('Division', divisionSchema);