import Booking from '../../Models/Booking.js';
import Package from '../../Models/Package.js';
import User from '../../Models/User.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import { cleanSearch, escapeRegex } from '../../Utils/SearchText.js';

const TYPES = ['trips', 'guests', 'bookings'];
const LIMIT = 5;

// searches ONLY inside the logged-in agency's own data, results grouped by type
export const search = async (agencyId, { q, type }) => {
  if (type && !TYPES.includes(type)) throw new ApiError(400, 'type must be trips, guests or bookings');
  const text = cleanSearch(q);
  const result = { trips: [], guests: [], bookings: [] };
  if (!text) return result;

  const rx = new RegExp(escapeRegex(text), 'i');
  const want = (name) => !type || type === name;

  const travellerIds = await Booking.find({ agency: agencyId }).distinct('user');
  const [matchedPackages, matchedUsers] = await Promise.all([
    Package.find({ agency: agencyId, title: rx }).select('title division price isActive').limit(LIMIT),
    User.find({ _id: { $in: travellerIds }, $or: [{ name: rx }, { email: rx }] }).select('name email').limit(LIMIT),
  ]);

  if (want('trips')) result.trips = matchedPackages;
  if (want('guests')) result.guests = matchedUsers;
  if (want('bookings')) {
    result.bookings = await Booking.find({
      agency: agencyId,
      $or: [
        { user: { $in: matchedUsers.map((u) => u._id) } },
        { package: { $in: matchedPackages.map((p) => p._id) } },
      ],
    })
      .sort('-createdAt').limit(LIMIT)
      .populate('user', 'name email').populate('package', 'title');
  }
  return result;
};
