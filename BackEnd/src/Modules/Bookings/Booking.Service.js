import Booking from '../../Models/Booking.js';
import Package from '../../Models/Package.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import { notify } from '../Notifications/Notification.Service.js';

export const createBooking = async ({ packageId, travelDate, people = 1 }, user) => {
  const pkg = await Package.findById(packageId);
  if (!pkg || !pkg.isActive || ['draft', 'paused'].includes(pkg.status)) throw new ApiError(404, 'Package not available');
  if (!travelDate || new Date(travelDate) < new Date()) throw new ApiError(400, 'Choose a future travel date');
  if (people < 1 || people > pkg.maxPeople) throw new ApiError(400, `People must be 1–${pkg.maxPeople}`);

  return Booking.create({
    user: user._id,
    package: pkg._id,
    agency: pkg.agency,
    travelDate,
    people,
    totalPrice: pkg.price * people,
    title: pkg.title,                                   // ← add
    divisions: [pkg.division],                          // ← add
    endDate: new Date(new Date(travelDate).getTime() + (pkg.durationDays - 1) * 86400000).toISOString().slice(0, 10), // ← add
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
  await booking.save();
  // let the traveller know (uses the teammate's notification system)
  const msg = { confirmed: ['Booking confirmed ✅', 'is confirmed by the agency.'], cancelled: ['Booking cancelled', 'was cancelled by the agency.'], completed: ['Trip completed', 'is marked as completed.'] }[status];
  notify(booking.user, { title: msg[0], body: `Your booking ${booking.reference || ''} ${msg[1]}`.replace('  ', ' '), kind: status === 'cancelled' ? 'warning' : 'success', link: 'my-bookings' })
    .catch((e) => console.warn('notify failed:', e.message));
  return booking;
};

export const cancelMine = async (id, user) => {
  const booking = await Booking.findById(id);
  if (!booking || !booking.user.equals(user._id)) throw new ApiError(404, 'Booking not found');
  if (booking.paymentStatus === 'paid') throw new ApiError(400, 'Paid bookings must be cancelled by the agency');
  booking.status = 'cancelled';
  return booking.save();
};


/* ---------- Used by the teammate's Traveller dashboard ---------- */

// Teammate's UI expects capitalised statuses: Planning / Confirmed / Completed / Cancelled
const UI_STATUS = { pending: 'Planning', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };

// Turn a booking document into the plain object the Traveller dashboard shows
export const serializeBooking = (b) => {
  const o = typeof b.toObject === 'function' ? b.toObject() : b;
  return {
    id: String(o._id),
    reference: o.reference,
    title: o.title,
    partnerName: o.partnerName || '',
    startDate: o.startDate,
    endDate: o.endDate || o.startDate,
    travelers: o.travelers ?? o.people ?? 1,
    startPoint: o.startPoint || '',
    interests: o.interests || [],
    divisions: o.divisions || [],
    totalBdt: o.totalBdt ?? o.totalPrice ?? 0,
    paidBdt: o.paidBdt ?? (o.paymentStatus === 'paid' ? o.totalPrice : 0),
    status: UI_STATUS[o.status] || o.status,
    paymentStatus: o.paymentStatus,
    packageId: o.package ? String(o.package._id || o.package) : null,
    createdAt: o.createdAt,
  };
};

// Mark this traveller's confirmed trips whose end date has passed as completed
export const syncCompleted = async (userId) => {
  const today = new Date().toISOString().slice(0, 10);
  const mine = { $or: [{ traveller: userId }, { user: userId }], endDate: { $lt: today } };
  await Booking.updateMany({ ...mine, status: 'confirmed' }, { status: 'completed' });
  await Booking.updateMany({ ...mine, status: 'Confirmed' }, { status: 'Completed' });
};