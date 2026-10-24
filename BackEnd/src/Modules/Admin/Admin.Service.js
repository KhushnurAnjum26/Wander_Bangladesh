import User from '../../Models/User.js';
import Agency from '../../Models/Agency.js';
import Package from '../../Models/Package.js';
import Booking from '../../Models/Booking.js';
import Payment from '../../Models/Payment.js';
import Report from '../../Models/Report.js';
import Review from '../../Models/Review.js';
import { ApiError } from '../../Utils/ApiResponse.js';

// helper: ?page=1&limit=10
const paginate = (q) => {
  const page = Math.max(+q.page || 1, 1);
  const limit = Math.min(+q.limit || 10, 100);
  return { page, limit, skip: (page - 1) * limit };
};
const listResult = (items, total, page, limit) => ({ items, total, page, pages: Math.ceil(total / limit) });

// ───────── DASHBOARD ─────────
export const getStats = async () => {
  const [users, travellers, agencies, pendingAgencies, packages, bookings, pendingBookings, openReports, revenueAgg, monthly] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'traveller' }),
      User.countDocuments({ role: 'agency' }),
      Agency.countDocuments({ status: 'pending' }),
      Package.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'pending' }),
      Report.countDocuments({ status: 'open' }),
      Payment.aggregate([{ $match: { status: 'success' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Payment.aggregate([
        { $match: { status: 'success' } },
        { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, revenue: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { '_id.y': -1, '_id.m': -1 } },
        { $limit: 12 },
      ]),
    ]);

  return {
    users, travellers, agencies, pendingAgencies, packages, bookings, pendingBookings, openReports,
    totalRevenue: revenueAgg[0]?.total || 0,
    monthlyRevenue: monthly.reverse().map((m) => ({ month: `${m._id.y}-${String(m._id.m).padStart(2, '0')}`, revenue: m.revenue, count: m.count })),
  };
};

// ───────── USERS ─────────
export const getUsers = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = {};
  if (q.role) filter.role = q.role;
  if (q.blocked) filter.isBlocked = q.blocked === 'true';
  if (q.search) filter.$or = [{ name: new RegExp(q.search, 'i') }, { email: new RegExp(q.search, 'i') }];
  const [items, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  return listResult(items, total, page, limit);
};

export const getUserById = async (id) => {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found');
  const [bookings, packages] = await Promise.all([
    Booking.find({ user: id }).populate('package', 'title').sort('-createdAt').limit(10),
    user.role === 'agency' ? Package.find({ agency: id }).select('title price isActive') : [],
  ]);
  return { user, bookings, packages };
};

export const updateUserRole = async (id, role, adminId) => {
  if (!['traveller', 'agency', 'admin'].includes(role)) throw new ApiError(400, 'Invalid role');
  if (id === String(adminId)) throw new ApiError(400, 'You cannot change your own role');
  const user = await User.findByIdAndUpdate(id, { role }, { new: true });
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};

export const setBlocked = async (id, isBlocked, adminId) => {
  if (id === String(adminId)) throw new ApiError(400, 'You cannot block yourself');
  const user = await User.findByIdAndUpdate(id, { isBlocked }, { new: true });
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};

export const deleteUser = async (id, adminId) => {
  if (id === String(adminId)) throw new ApiError(400, 'You cannot delete yourself');
  const user = await User.findByIdAndDelete(id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'agency') {
    await Promise.all([Package.updateMany({ agency: id }, { isActive: false }), Agency.deleteOne({ user: id })]);
  }
};

// ───────── AGENCIES ─────────
export const getAgencies = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = q.status ? { status: q.status } : {};
  const [items, total] = await Promise.all([
    Agency.find(filter).populate('user', 'name email isBlocked').sort('-createdAt').skip(skip).limit(limit),
    Agency.countDocuments(filter),
  ]);
  return listResult(items, total, page, limit);
};

export const approveAgency = async (agencyId) => {
  const agency = await Agency.findByIdAndUpdate(agencyId, { status: 'approved', rejectionReason: '' }, { new: true });
  if (!agency) throw new ApiError(404, 'Agency not found');
  await User.findByIdAndUpdate(agency.user, { isApproved: true });
  return agency;
};

export const rejectAgency = async (agencyId, reason = '') => {
  const agency = await Agency.findByIdAndUpdate(agencyId, { status: 'rejected', rejectionReason: reason }, { new: true });
  if (!agency) throw new ApiError(404, 'Agency not found');
  await User.findByIdAndUpdate(agency.user, { isApproved: false });
  return agency;
};

// ───────── PACKAGES ─────────
export const getPackages = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = {};
  if (q.division) filter.division = q.division;
  if (q.active) filter.isActive = q.active === 'true';
  if (q.search) filter.title = new RegExp(q.search, 'i');
  const [items, total] = await Promise.all([
    Package.find(filter).populate('agency', 'name email').sort('-createdAt').skip(skip).limit(limit),
    Package.countDocuments(filter),
  ]);
  return listResult(items, total, page, limit);
};

export const togglePackage = async (id) => {
  const pkg = await Package.findById(id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  pkg.isActive = !pkg.isActive;
  return pkg.save();
};

export const deletePackage = async (id) => {
  const pkg = await Package.findByIdAndDelete(id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  await Review.deleteMany({ package: id });
};

// ───────── BOOKINGS ─────────
export const getBookings = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.paymentStatus) filter.paymentStatus = q.paymentStatus;
  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('user', 'name email')
      .populate('agency', 'name')
      .populate('package', 'title price')
      .sort('-createdAt').skip(skip).limit(limit),
    Booking.countDocuments(filter),
  ]);
  return listResult(items, total, page, limit);
};

export const updateBookingStatus = async (id, status) => {
  if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) throw new ApiError(400, 'Invalid status');
  const booking = await Booking.findByIdAndUpdate(id, { status }, { new: true });
  if (!booking) throw new ApiError(404, 'Booking not found');
  return booking;
};

// ───────── PAYMENTS ─────────
export const getPayments = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = q.status ? { status: q.status } : {};
  const [items, total] = await Promise.all([
    Payment.find(filter).populate('user', 'name email').populate('booking', 'totalPrice status')
      .sort('-createdAt').skip(skip).limit(limit),
    Payment.countDocuments(filter),
  ]);
  return listResult(items, total, page, limit);
};

// ───────── REPORTS ─────────
export const getReports = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = q.status ? { status: q.status } : {};
  const [items, total] = await Promise.all([
    Report.find(filter).populate('reporter', 'name email').sort('-createdAt').skip(skip).limit(limit),
    Report.countDocuments(filter),
  ]);
  return listResult(items, total, page, limit);
};

export const resolveReport = async (id, { status = 'resolved', adminNote = '' }) => {
  if (!['resolved', 'dismissed', 'open'].includes(status)) throw new ApiError(400, 'Invalid status');
  const report = await Report.findByIdAndUpdate(id, { status, adminNote }, { new: true });
  if (!report) throw new ApiError(404, 'Report not found');
  return report;
};

// ───────── REVIEWS ─────────
export const deleteReview = async (id) => {
  const review = await Review.findByIdAndDelete(id);
  if (!review) throw new ApiError(404, 'Review not found');
  // recalc package rating
  const [agg] = await Review.aggregate([{ $match: { package: review.package } }, { $group: { _id: null, avg: { $avg: '$rating' } } }]);
  await Package.findByIdAndUpdate(review.package, { rating: agg ? +agg.avg.toFixed(1) : 0 });
};