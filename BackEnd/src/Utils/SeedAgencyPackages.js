// Adds ready-made tour packages for one agency account: most are published, a few are
// drafts and a few are paused, so every tab of the Experiences page has something to show.
//
//   cd BackEnd
//   node src/Utils/SeedAgencyPackages.js agency@email.com
//
// - Uses MONGO_URI from .env (the shared team database), so run it once.
// - Safe to run again: a package with the same title for the same agency is skipped.
// - Drafts and paused packages are hidden from travellers; only published ones are bookable.
// - Delete a package later from the agency dashboard (Experiences -> Open details -> Delete).
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../Models/User.js';
import Package from '../Models/Package.js';

const email = (process.argv[2] || process.env.AGENCY_EMAIL || '').toLowerCase();
if (!email) {
  console.error('Usage: node src/Utils/SeedAgencyPackages.js agency@email.com');
  process.exit(1);
}

// price is BDT per traveller. Categories: adventure | cultural | nature | water | wellness
const PACKAGES = [
  { title: 'Tea & Hills Signature', division: 'sylhet', category: 'nature', durationDays: 3, price: 12500, maxPeople: 12,
    description: 'Walk through the Srimangal tea gardens, Lawachara rainforest and the Ratargul swamp forest, with a night in a hill-side lodge.' },
  { title: 'Sundarbans Wildlife Cruise', division: 'khulna', category: 'water', durationDays: 3, price: 18000, maxPeople: 20,
    description: 'Board a river cruise into the Sundarbans mangrove forest. Look for deer, crocodiles and the Royal Bengal tiger with a forest guide.' },
  { title: 'Old Dhaka Food & Culture Walk', division: 'dhaka', category: 'cultural', durationDays: 1, price: 2500, maxPeople: 15,
    description: 'A guided day through Old Dhaka: Ahsan Manzil, Armanitola, Shakhari Bazar and the famous street food, with a rickshaw ride.' },
  { title: 'Kaptai Lake Weekend', division: 'chattogram', category: 'water', durationDays: 3, price: 9500, maxPeople: 16,
    description: 'Boat across Kaptai Lake, visit the Hanging Bridge in Rangamati and meet local hill communities. Lunch and stay included.' },
  { title: "Cox's Bazar Beach Escape", division: 'chattogram', category: 'water', durationDays: 4, price: 14000, maxPeople: 25,
    description: "Four days on the world's longest natural sea beach, with Himchari, Inani Beach and a sunset boat ride." },
  { title: 'Saint Martin Island Getaway', division: 'chattogram', category: 'adventure', durationDays: 3, price: 11500, maxPeople: 20,
    description: "Sail to Bangladesh's only coral island. Beach walks, snorkelling-style reef trips and fresh seafood." },
  { title: 'Bandarban Sky Trek', division: 'chattogram', category: 'adventure', durationDays: 4, price: 16500, maxPeople: 10,
    description: 'Trek to Nilgiri and Boga Lake with a local guide. Stay in tribal homestays and see the clouds from the hilltops.' },
  { title: 'Rajshahi Heritage Trail', division: 'rajshahi', category: 'cultural', durationDays: 3, price: 10500, maxPeople: 18,
    description: 'Puthia temple complex, Varendra Research Museum and the Padma riverside, with a local silk-weaving workshop visit.' },
  { title: 'Rangpur Palaces & Rivers', division: 'rangpur', category: 'cultural', durationDays: 2, price: 7500, maxPeople: 15,
    description: 'Tajhat Palace, Carmichael College and a morning on the Teesta river banks, with a village lunch.' },
  { title: 'Barishal River Life Tour', division: 'barishal', category: 'nature', durationDays: 2, price: 6500, maxPeople: 20,
    description: 'Glide through the floating guava market and the canals of Barishal in a country boat. Includes a local-style meal.' },
  { title: 'Mymensingh Wellness Retreat', division: 'mymensingh', category: 'wellness', durationDays: 2, price: 8200, maxPeople: 10,
    description: 'A quiet riverside retreat with morning yoga, a healthy local menu and a visit to the Shashi Lodge and Brahmaputra ghat.' },

  // ---- drafts: still being written, not visible to travellers
  { title: 'Sajek Valley Cloud Trek', division: 'chattogram', category: 'adventure', durationDays: 3, price: 13500, maxPeople: 12, status: 'draft',
    description: 'Sunrise above the clouds at Sajek, with a hill-tribe village walk. Itinerary still being finalised.' },
  { title: 'Ratargul Swamp Forest Boat Ride', division: 'sylhet', category: 'nature', durationDays: 1, price: 3500, maxPeople: 14, status: 'draft',
    description: 'A half-day boat trip through the only freshwater swamp forest in Bangladesh. Pricing and boat partner to be confirmed.' },
  { title: 'Old Dhaka Rickshaw Art Tour', division: 'dhaka', category: 'cultural', durationDays: 1, price: 2200, maxPeople: 10, status: 'draft',
    description: 'See the painted rickshaws of Dhaka and meet the artists who make them. Route to be decided.' },

  // ---- paused: seasonal or temporarily off, hidden from travellers
  { title: 'Tanguar Haor Winter Cruise', division: 'sylhet', category: 'water', durationDays: 3, price: 15500, maxPeople: 16, status: 'paused',
    description: 'A houseboat journey across the Tanguar Haor wetland, best in winter when migratory birds arrive. Paused until the season opens.' },
  { title: 'Sonargaon Heritage Day Trip', division: 'dhaka', category: 'cultural', durationDays: 1, price: 3000, maxPeople: 20, status: 'paused',
    description: 'Folk Art Museum and the old merchant houses of Panam Nagar. Paused while the guide is unavailable.' },
  { title: 'Kuakata Sunrise & Sunset Retreat', division: 'barishal', category: 'wellness', durationDays: 3, price: 9800, maxPeople: 18, status: 'paused',
    description: 'See both the sunrise and the sunset from the same beach at Kuakata. Paused during the monsoon.' },
];

// next 8 Fridays from today, so travellers always see upcoming dates
const upcomingFridays = (count = 8) => {
  const dates = [];
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  while (dates.length < count) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() === 5) dates.push(new Date(d));
  }
  return dates;
};

const dryRun = process.argv.includes('--check');

if (dryRun) {
  // only checks that the data is valid, does not touch the database
  const dates = upcomingFridays();
  for (const p of PACKAGES) {
    const doc = new Package({ ...p, agency: new mongoose.Types.ObjectId(), status: p.status ?? 'published', availableDates: dates });
    const err = doc.validateSync();
    console.log(err ? `INVALID ${p.title}: ${err.message}` : `ok  ${p.title}`);
  }
  process.exit(0);
}

await mongoose.connect(process.env.MONGO_URI);
try {
  const agency = await User.findOne({ email });
  if (!agency) throw new Error(`No user with email ${email}`);
  if (agency.role !== 'agency') throw new Error(`${email} is a ${agency.role} account, not an agency`);

  let added = 0;
  for (const p of PACKAGES) {
    const exists = await Package.exists({ agency: agency._id, title: p.title });
    if (exists) { console.log(`skip  ${p.title} (already there)`); continue; }
    await Package.create({ ...p, agency: agency._id, status: p.status ?? 'published', availableDates: upcomingFridays() });
    console.log(`added ${p.title} (${p.status ?? 'published'})`);
    added += 1;
  }
  console.log(`Done: ${added} package(s) added for ${agency.name} <${email}>`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
