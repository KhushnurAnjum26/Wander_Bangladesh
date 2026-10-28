import mongoose from 'mongoose';
import Booking from '../../Models/Booking.js';
import User from '../../Models/User.js';
import Package from '../../Models/Package.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination, { paginated } from '../../Utils/Pagination.js';
import { cleanSearch, escapeRegex } from '../../Utils/SearchText.js';

const STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'];
const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'];

// a booking can only move forward one step at a time
const NEXT_STATUS = { pending: 'confirmed', confirmed: 'completed' };

const withDetails = (query) =>
  query
    .populate('user', 'name email')
    .populate('package', 'title division durationDays price images');

// finds a booking ONLY if it belongs to this agency
const findOwnBooking = async (agencyId, id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid booking id');
  const booking = await Booking.findOne({ _id: id, agency: agencyId });
  if (!booking) throw new ApiError(404, 'Booking not found');
  return booking;
};

export const listBookings = async (agencyId, query) => {
  const paging = getPagination(query);
  const filter = { agency: agencyId };

  if (query.status) {
    if (!STATUSES.includes(query.status)) throw new ApiError(400, 'Invalid status filter');
    filter.status = query.status;
  }
  if (query.paymentStatus) {
    if (!PAYMENT_STATUSES.includes(query.paymentStatus)) throw new ApiError(400, 'Invalid payment status filter');
    filter.paymentStatus = query.paymentStatus;
  }

  // search by traveller name/email or by experience title
  const search = cleanSearch(query.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const [users, packages] = await Promise.all([
      User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id'),
      Package.find({ agency: agencyId, title: rx }).select('_id'),
    ]);
    filter.$or = [
      { user: { $in: users.map((u) => u._id) } },
      { package: { $in: packages.map((p) => p._id) } },
    ];
  }

  const [items, total] = await Promise.all([
    withDetails(Booking.find(filter).sort('-createdAt').skip(paging.skip).limit(paging.limit)),
    Booking.countDocuments(filter),
  ]);
  return paginated(items, total, paging);
};

export const getBooking = async (agencyId, id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid booking id');
  const booking = await withDetails(Booking.findOne({ _id: id, agency: agencyId }));
  if (!booking) throw new ApiError(404, 'Booking not found');
  return booking;
};

export const updateBookingStatus = async (agencyId, id, status) => {
  if (!STATUSES.includes(status)) throw new ApiError(400, 'Invalid status');
  if (status === 'cancelled') throw new ApiError(400, 'Use the cancel endpoint to cancel a booking');

  const booking = await findOwnBooking(agencyId, id);
  if (NEXT_STATUS[booking.status] !== status) {
    throw new ApiError(409, `A ${booking.status} booking cannot become ${status}`);
  }
  booking.status = status;
  await booking.save();
  return getBooking(agencyId, id);
};

export const cancelBooking = async (agencyId, id) => {
  const booking = await findOwnBooking(agencyId, id);
  if (['cancelled', 'completed'].includes(booking.status)) {
    throw new ApiError(409, `A ${booking.status} booking cannot be cancelled`);
  }
  booking.status = 'cancelled';
  await booking.save();
  return getBooking(agencyId, id);
};
