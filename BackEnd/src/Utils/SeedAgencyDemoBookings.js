// Demo travellers + bookings for ONE agency, so the Customers, Bookings, Analytics and Overview
// pages have something to show.   (Run SeedAgencyPackages.js first: bookings need packages.)
//
//   cd BackEnd
//   node src/Utils/SeedAgencyDemoBookings.js agency@email.com           add the demo data
//   node src/Utils/SeedAgencyDemoBookings.js agency@email.com --remove  delete ONLY the demo data
//   node src/Utils/SeedAgencyDemoBookings.js agency@email.com --check   validate only, no database
//
// - Demo travellers use the email  demo.*@wander-demo.test  (password: Demo@12345)
// - Demo bookings have a reference starting with DEMO-, so --remove deletes exactly those.
// - It writes NO payments. "paid" bookings count as spent money on the Customers page, but the
//   Payments page and revenue charts read real payment records (made by the payment flow).
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../Models/User.js';
import Package from '../Models/Package.js';
import Booking from '../Models/Booking.js';

const email = (process.argv[2] || '').toLowerCase();
const remove = process.argv.includes('--remove');
const checkOnly = process.argv.includes('--check');
if (!email) {
  console.error('Usage: node src/Utils/SeedAgencyDemoBookings.js agency@email.com [--remove | --check]');
  process.exit(1);
}

const DOMAIN = '@wander-demo.test';
const PASSWORD = 'Demo@12345';
const TRAVELLERS = [
  { name: 'Camille Nguyen', email: `demo.camille${DOMAIN}` },
  { name: 'Rafiq Ahmed', email: `demo.rafiq${DOMAIN}` },
  { name: 'Anika Rahman', email: `demo.anika${DOMAIN}` },
  { name: 'Tanvir Hasan', email: `demo.tanvir${DOMAIN}` },
  { name: 'Mei Lin', email: `demo.mei${DOMAIN}` },
];

const DAY = 86400000;
const daysFromNow = (n) => new Date(Date.now() + n * DAY);

// [traveller index, package index, people, status, paymentStatus, travel day offset, booked N days ago]
const PLAN = [
  [0, 0, 2, 'completed', 'paid', -60, 90], [0, 3, 2, 'completed', 'paid', -20, 45], [0, 1, 4, 'confirmed', 'paid', 25, 5],
  [1, 2, 3, 'completed', 'paid', -45, 70], [1, 4, 2, 'confirmed', 'unpaid', 18, 3],
  [2, 0, 2, 'pending', 'unpaid', 30, 1], [2, 5, 2, 'confirmed', 'paid', 40, 10],
  [3, 1, 5, 'cancelled', 'unpaid', 15, 20], [3, 6, 2, 'completed', 'paid', -10, 40],
  [4, 7, 2, 'pending', 'unpaid', 35, 2], [4, 3, 3, 'completed', 'paid', -75, 110], [4, 8, 2, 'confirmed', 'paid', 22, 6],
];

const buildBookings = (packages, userIds) => PLAN.map(([t, p, people, status, paymentStatus, travelOffset, bookedAgo], i) => {
  const pkg = packages[p % packages.length];
  const travelDate = daysFromNow(travelOffset);
  return {
    reference: `DEMO-${String(i + 1).padStart(3, '0')}`,
    user: userIds[t], package: pkg._id, agency: pkg.agency, partnerName: '', title: pkg.title,
    divisions: [pkg.division], people, travelers: people, totalPrice: pkg.price * people,
    travelDate, status, paymentStatus, createdAt: daysFromNow(-bookedAgo),
  };
});

if (checkOnly) {
  const fakePkgs = Array.from({ length: 9 }, (_, i) => ({ _id: new mongoose.Types.ObjectId(), agency: new mongoose.Types.ObjectId(), title: `P${i}`, division: 'dhaka', price: 5000 }));
  const ids = TRAVELLERS.map(() => new mongoose.Types.ObjectId());
  // validate() (not validateSync) so the model's pre-validate hook fills the twin fields like create() does
  for (const b of buildBookings(fakePkgs, ids)) {
    try { await new Booking(b).validate(); console.log(`ok  ${b.reference} ${b.status}/${b.paymentStatus}`); }
    catch (err) { console.log(`INVALID ${b.reference}: ${err.message}`); }
  }
  TRAVELLERS.forEach((t) => { const err = new User({ ...t, password: PASSWORD, role: 'traveller' }).validateSync(); console.log(err ? `INVALID ${t.email}` : `ok  ${t.email}`); });
  process.exit(0);
}

await mongoose.connect(process.env.MONGO_URI);
try {
  const agency = await User.findOne({ email });
  if (!agency) throw new Error(`No user with email ${email}`);
  if (agency.role !== 'agency') throw new Error(`${email} is a ${agency.role} account, not an agency`);

  if (remove) {
    const demoUsers = await User.find({ email: { $regex: `${DOMAIN.replace('.', '\\.')}$` } }).distinct('_id');
    const b = await Booking.deleteMany({ agency: agency._id, reference: /^DEMO-/ });
    const u = await User.deleteMany({ _id: { $in: demoUsers } });
    console.log(`Removed ${b.deletedCount} demo booking(s) and ${u.deletedCount} demo traveller(s)`);
  } else {
    const packages = await Package.find({ agency: agency._id, status: 'published' }).sort('createdAt');
    if (packages.length < 3) throw new Error('Run SeedAgencyPackages.js first: this agency needs published packages');

    const userIds = [];
    for (const t of TRAVELLERS) {
      let user = await User.findOne({ email: t.email });
      if (!user) user = await User.create({ ...t, password: PASSWORD, role: 'traveller', isApproved: true });
      userIds.push(user._id);
    }

    let added = 0;
    for (const b of buildBookings(packages, userIds)) {
      if (await Booking.exists({ reference: b.reference })) continue;
      await Booking.create(b);
      added += 1;
    }
    console.log(`Done: ${TRAVELLERS.length} demo travellers ready, ${added} booking(s) added for ${agency.name}`);
    console.log(`Demo traveller login: ${TRAVELLERS[0].email} / ${PASSWORD}`);
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
