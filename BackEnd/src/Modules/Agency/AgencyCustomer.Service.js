import mongoose from 'mongoose';
import Booking from '../../Models/Booking.js';
import User from '../../Models/User.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination, { paginated } from '../../Utils/Pagination.js';
import { cleanSearch, escapeRegex } from '../../Utils/SearchText.js';

const toObjectId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid customer id');
  return new mongoose.Types.ObjectId(id);
};

// one row per traveller who booked with THIS agency: how many bookings, how much spent, last booking
const groupByTraveller = (bookings) => {
  const byUser = new Map();
  for (const b of bookings) {
    const key = String(b.user);
    const row = byUser.get(key) || { id: b.user, bookings: 0, totalSpent: 0, lastBookingAt: b.createdAt };
    row.bookings += 1;
    if (b.paymentStatus === 'paid' && b.status !== 'cancelled') row.totalSpent += b.totalPrice;
    if (b.createdAt > row.lastBookingAt) row.lastBookingAt = b.createdAt;
    byUser.set(key, row);
  }
  return [...byUser.values()];
};

const loadTravellers = (agencyId, userFilter) =>
  Booking.find({ agency: agencyId, ...(userFilter && { user: userFilter }) })
    .select('user createdAt totalPrice paymentStatus status').lean();

const toCustomer = (row, user) => ({
  id: row.id,
  name: user?.name || 'Unknown traveller',
  email: user?.email || '',
  bookings: row.bookings,
  totalSpent: row.totalSpent,
  lastBookingAt: row.lastBookingAt,
  status: row.bookings > 1 ? 'Returning' : 'New',
});

export const listCustomers = async (agencyId, query) => {
  const paging = getPagination(query);
  let rows = groupByTraveller(await loadTravellers(agencyId));

  // search by name or email, only among this agency's own travellers
  const search = cleanSearch(query.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const matched = await User.find({ _id: { $in: rows.map((r) => r.id) }, $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    const allowed = new Set(matched.map(String));
    rows = rows.filter((r) => allowed.has(String(r.id)));
  }

  rows.sort((a, b) => b.lastBookingAt - a.lastBookingAt || String(a.id).localeCompare(String(b.id)));
  const pageRows = rows.slice(paging.skip, paging.skip + paging.limit);

  const users = await User.find({ _id: { $in: pageRows.map((r) => r.id) } }).select('name email'); // never loads the password
  const byId = Object.fromEntries(users.map((u) => [String(u._id), u]));

  return paginated(pageRows.map((r) => toCustomer(r, byId[String(r.id)])), rows.length, paging);
};

export const getCustomer = async (agencyId, id) => {
  const userId = toObjectId(id);
  const [row] = groupByTraveller(await loadTravellers(agencyId, userId));
  if (!row) throw new ApiError(404, 'Customer not found'); // never booked with this agency
  return toCustomer(row, await User.findById(userId).select('name email'));
};

export const getCustomerBookings = async (agencyId, id, query) => {
  const userId = toObjectId(id);
  const paging = getPagination(query);
  const filter = { agency: agencyId, user: userId };

  const [items, total] = await Promise.all([
    Booking.find(filter).sort('-createdAt').skip(paging.skip).limit(paging.limit)
      .populate('package', 'title division durationDays price'),
    Booking.countDocuments(filter),
  ]);
  if (!total) throw new ApiError(404, 'Customer not found');
  return paginated(items, total, paging);
};
