import mongoose from 'mongoose';

const { Schema } = mongoose;

export const SPOT_TYPES = ['nature', 'cultural', 'historical', 'adventure', 'wellness'];
export const ACTIVITY_CATEGORIES = ['adventure', 'cultural', 'nature', 'water', 'wellness'];
export const DIFFICULTIES = ['Easy', 'Moderate', 'Hard'];
export const FACILITY_TYPES = ['washroom', 'religious', 'medical', 'information', 'wellness'];
export const ROUTE_TYPES = ['road', 'air', 'boat'];
export const PRICE_RANGES = ['$', '$$', '$$$'];

const str = (required = false) => ({ type: String, trim: true, required });

const touristSpotSchema = new Schema({
  name: str(true),
  description: str(),
  image: str(),
  type: { type: String, enum: SPOT_TYPES, required: true },
  mapX: { type: Number, required: true },
  mapY: { type: Number, required: true },
  details: str(), // long text shown in the "details" popup
});

const popularAreaSchema = new Schema({
  name: str(true),
  description: str(),
  image: str(),
  highlight: str(),
  category: str(), // used by the filter tabs on Khulna / Rajshahi / Rangpur pages
  details: str(),
});

const routeSchema = new Schema({
  from: str(true),
  to: str(true),
  distance: str(),
  duration: str(),
  costUSD: str(), // text such as "৳500–1,200" (name kept so existing pages keep working)
  type: { type: String, enum: ROUTE_TYPES, required: true },
  notes: str(),
});

const restaurantSchema = new Schema({
  name: str(true),
  cuisine: str(),
  priceRange: { type: String, enum: PRICE_RANGES, default: '$' },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  speciality: str(),
  location: str(),
  tags: [String], // e.g. halal, vegetarian-friendly, seafood, street-food, family-friendly (used by the AI dining assistant)
});

const activitySchema = new Schema({
  name: str(true),
  category: { type: String, enum: ACTIVITY_CATEGORIES, required: true },
  duration: str(),
  costUSD: str(),
  difficulty: { type: String, enum: DIFFICULTIES, default: 'Easy' },
  description: str(),
  icon: str(),
});

const facilitySchema = new Schema({
  name: str(true),
  type: { type: String, enum: FACILITY_TYPES, required: true },
  location: str(),
  cost: str(),
  notes: str(),
});

const divisionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z][a-z0-9-]*$/ }, // 'dhaka', 'sylhet'...
    name: str(true),
    tagline: str(),
    description: str(true),
    heroImage: str(),
    cardImage: str(),
    mapColor: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#1e3d28' },
    tags: [String],
    capital: str(),
    area: str(),
    population: str(),
    elevation: str(),
    touristSpots: [touristSpotSchema],
    popularAreas: [popularAreaSchema],
    routes: [routeSchema],
    restaurants: [restaurantSchema],
    activities: [activitySchema],
    facilities: [facilitySchema],
    layout: { type: String, enum: ['standard', 'special'], default: 'standard' }, // which page design to use
    isPublished: { type: Boolean, default: false }, // false => "Coming soon", detail page hidden
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Division', divisionSchema);