import Booking from '../../Models/Booking.js';
import Package from '../../Models/Package.js';
import { ApiError } from '../../Utils/ApiResponse.js';

export const createBooking = async ({ packageId, travelDate, people = 1 }, user) => {
  const pkg = await Package.findById(packageId);
  if (!pkg || !pkg.isActive) throw new ApiError(404, 'Package not available');
  if (!travelDate || new Date(travelDate) < new Date()) throw new ApiError(400, 'Choose a future travel date');
  if (people < 1 || people > pkg.maxPeople) throw new ApiError(400, `People must be 1–${pkg.maxPeople}`);

  return Booking.create({
    user: user._id,
    package: pkg._id,
    agency: pkg.agency,
    travelDate,
    people,
    totalPrice: pkg.price * people, // price is always calculated on the server
  });
};

export const getMyBookings = (userId) =>
  Booking.find({ user: userId }).populate('package', 'title division price durationDays images').sort('-createdAt');

export const getAgencyBookings = (agencyId) =>
  Booking.find({ agency: agencyId }).populate('user', 'name email').populate('package', 'title').sort('-createdAt');

export const updateStatus = async (id, status, user) => {
  if (!['confirmed', 'cancelled', 'completed'].includes(status)) throw new ApiError(400, 'Invalid status');
  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (user.role !== 'admin' && !booking.agency.equals(user._id)) throw new ApiError(403, 'Not your booking');
  booking.status = status;
  return booking.save();
};

export const cancelMine = async (id, user) => {
  const booking = await Booking.findById(id);
  if (!booking || !booking.user.equals(user._id)) throw new ApiError(404, 'Booking not found');
  if (booking.paymentStatus === 'paid') throw new ApiError(400, 'Paid bookings must be cancelled by the agency');
  booking.status = 'cancelled';
  return booking.save();
};
