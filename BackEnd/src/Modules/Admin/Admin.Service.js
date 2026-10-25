import User from '../../Models/User.js';
import Agency from '../../Models/Agency.js';
import Package from '../../Models/Package.js';
import Booking from '../../Models/Booking.js';
import Payment from '../../Models/Payment.js';
import Report from '../../Models/Report.js';
import Review from '../../Models/Review.js';
import { sslcz } from '../../Config/Payment.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import { SupportRequest } from '../../Models/SupportRequest.js';
import { notify } from '../Notifications/Notification.Service.js';
import { getCommissionRate, getSettings, saveSettings } from '../../Utils/Settings.js';

// Send a notification without ever breaking the admin action if it fails
const tell = (userId, msg) => (userId ? notify(userId, msg).catch((e) => console.warn('notify failed:', e.message)) : null);

// helper: ?page=1&limit=10
const paginate = (q) => {
  const page = Math.max(+q.page || 1, 1);
  const limit = Math.min(+q.limit || 10, 100);
  return { page, limit, skip: (page - 1) * limit };
};
const listResult = (items, total, page, limit) => ({ items, total, page, pages: Math.ceil(total / limit) });

// Platform commission, e.g. COMMISSION_RATE=0.1 in .env → 10%

// ───────── DASHBOARD ─────────
export const getStats = async () => {
  const [users, travellers, agencies, pendingAgencies, packages, bookings, pendingBookings, openReports, revenueAgg, monthly, openSupport, rate] =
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
      SupportRequest.countDocuments({ status: { $in: ['Open', 'In progress'] } }),
      getCommissionRate(),
    ]);

  const totalRevenue = revenueAgg[0]?.total || 0;
  return {
    users, travellers, agencies, pendingAgencies, packages, bookings, pendingBookings, openReports, openSupport,
    totalRevenue,
    commissionRate: rate,
    platformCommission: Math.round(totalRevenue * rate),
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
  const [bookings, packages, payments, agency, agencyBookings, supportRequests] = await Promise.all([
    Booking.find({ user: id }).populate('package', 'title division').sort('-createdAt').limit(10),
    user.role === 'agency' ? Package.find({ agency: id }).select('title price division isActive rating').sort('-createdAt') : [],
    Payment.find({ user: id }).sort('-createdAt').limit(10),
    user.role === 'agency' ? Agency.findOne({ user: id }) : null,
    user.role === 'agency' ? Booking.countDocuments({ agency: id }) : 0,
    SupportRequest.find({ user: id }).sort('-createdAt').limit(5),
  ]);
  const totalSpent = payments.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount, 0);
  return { user, bookings, packages, payments, agency, agencyBookings, supportRequests, totalSpent };
};

export const updateUserRole = async (id, role, adminId) => {
  if (!['traveller', 'agency', 'admin'].includes(role)) throw new ApiError(400, 'Invalid role');
  if (id === String(adminId)) throw new ApiError(400, 'You cannot change your own role');
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin' && role !== 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) {
    throw new ApiError(400, 'You cannot remove the last admin');
  }
  user.role = role;
  if (role === 'agency') {
    // an admin made this agency, so it starts approved; create its profile if it has none
    user.isApproved = true;
    await Agency.updateOne(
      { user: user._id },
      { $setOnInsert: { user: user._id, companyName: user.name, status: 'approved' } },
      { upsert: true }
    );
  } else {
    user.isApproved = true;
  }
  await user.save();
  return user;
};

// Admin creates an account directly (the only way to create a new admin)
export const createUser = async ({ name, email, password, role = 'admin' }) => {
  if (!name?.trim() || !email?.trim() || !password) throw new ApiError(400, 'Name, email and password are required');
  if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  if (!['traveller', 'agency', 'admin'].includes(role)) throw new ApiError(400, 'Invalid role');
  if (await User.findOne({ email: email.toLowerCase() })) throw new ApiError(409, 'Email already registered');
  const user = await User.create({ name: name.trim(), email, password, role, isApproved: true });
  if (role === 'agency') await Agency.create({ user: user._id, companyName: user.name, status: 'approved' });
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
  tell(agency.user, { title: 'Your agency is approved 🎉', body: `${agency.companyName} can now publish tour packages.`, kind: 'success', link: 'dashboard' });
  return agency;
};

export const rejectAgency = async (agencyId, reason = '') => {
  const agency = await Agency.findByIdAndUpdate(agencyId, { status: 'rejected', rejectionReason: reason }, { new: true });
  if (!agency) throw new ApiError(404, 'Agency not found');
  await User.findByIdAndUpdate(agency.user, { isApproved: false });
  tell(agency.user, { title: 'Agency verification not approved', body: reason ? `Reason: ${reason}` : 'Please contact support for details.', kind: 'warning', link: 'dashboard' });
  return agency;
};

// Earnings per agency from successful payments, minus platform commission
export const getAgencyEarnings = async () => {
  const rate = await getCommissionRate();
  const rows = await Payment.aggregate([
    { $match: { status: 'success' } },
    { $lookup: { from: 'bookings', localField: 'booking', foreignField: '_id', as: 'booking' } },
    { $unwind: '$booking' },
    { $group: { _id: '$booking.agency', gross: { $sum: '$amount' }, payments: { $sum: 1 } } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'agency' } },
    { $unwind: { path: '$agency', preserveNullAndEmptyArrays: true } },
    { $sort: { gross: -1 } },
  ]);
  return {
    commissionRate: rate,
    items: rows.map((r) => ({
      agencyId: r._id,
      name: r.agency?.name || 'Deleted agency',
      email: r.agency?.email || '',
      payments: r.payments,
      gross: r.gross,
      commission: Math.round(r.gross * rate),
      payout: Math.round(r.gross * (1 - rate)),
    })),
  };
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

const STATUS_MSG = {
  confirmed: ['Booking confirmed ✅', 'is confirmed. Have a great trip!', 'success'],
  completed: ['Trip completed', 'is marked as completed. We hope you enjoyed it!', 'info'],
  cancelled: ['Booking cancelled', 'has been cancelled.', 'warning'],
  pending: ['Booking updated', 'is pending again.', 'info'],
};

// refund: undefined | 'gateway' | 'manual'  (only used when cancelling a paid booking)
export const updateBookingStatus = async (id, status, refund) => {
  if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) throw new ApiError(400, 'Invalid status');
  const booking = await Booking.findById(id).populate('package', 'title');
  if (!booking) throw new ApiError(404, 'Booking not found');

  let refunded = false;
  if (status === 'cancelled' && refund && booking.paymentStatus === 'paid') {
    const payment = await Payment.findOne({ booking: id, status: 'success' }).sort('-createdAt');
    if (payment) {
      await refundPayment(payment._id, { note: 'Booking cancelled by admin', manual: refund === 'manual' });
      refunded = true;
    }
  }

  booking.status = status;
  await booking.save();
  const [title, text, kind] = STATUS_MSG[status];
  tell(booking.user, {
    title,
    body: `Your booking for ${booking.package?.title || booking.title || 'your trip'} ${text}${refunded ? ' A refund has been issued.' : ''}`,
    kind,
    link: 'my-bookings',
  });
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

// Refund a successful payment. manual=true → just record it (e.g. refunded by cash/bank transfer)
export const refundPayment = async (id, { note = '', manual = false } = {}) => {
  const payment = await Payment.findById(id);
  if (!payment) throw new ApiError(404, 'Payment not found');
  if (payment.status !== 'success') throw new ApiError(400, 'Only successful payments can be refunded');

  if (!manual) {
    if (!payment.bankTranId) throw new ApiError(400, 'No bank transaction ID stored for this payment — use manual refund');
    const res = await sslcz().initiateRefund({
      refund_amount: payment.amount,
      refund_remarks: note || 'Refund by Wander Bangladesh',
      bank_tran_id: payment.bankTranId,
      refe_id: payment.transactionId,
    });
    if (res?.status !== 'success') throw new ApiError(502, res?.errorReason || 'Gateway refused the refund — try manual refund');
    payment.refundRefId = res.refund_ref_id;
  }

  payment.status = 'refunded';
  payment.refundNote = note;
  payment.refundedAt = new Date();
  await payment.save();
  await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: 'refunded', status: 'cancelled' });
  tell(payment.user, { title: 'Refund issued', body: `৳${payment.amount.toLocaleString()} has been refunded${note ? ` — ${note}` : ''}.`, kind: 'info', link: 'my-bookings' });
  return payment;
};

// ───────── REPORTS ─────────
export const getReports = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = q.status ? { status: q.status } : {};
  const [items, total] = await Promise.all([
    Report.find(filter).populate('reporter', 'name email').sort('-createdAt').skip(skip).limit(limit).lean(),
    Report.countDocuments(filter),
  ]);
  // Describe what was reported so the admin can see it and act on it
  const withTargets = await Promise.all(items.map(async (r) => ({ ...r, target: await describeTarget(r.targetType, r.targetId) })));
  return listResult(withTargets, total, page, limit);
};

async function describeTarget(type, id) {
  try {
    if (type === 'package') {
      const p = await Package.findById(id).populate('agency', 'name');
      return p ? { label: p.title, sub: `by ${p.agency?.name || 'unknown agency'} · ${p.isActive ? 'live' : 'hidden'}`, active: p.isActive, packageId: p._id } : { label: 'Deleted package' };
    }
    if (type === 'review') {
      const rv = await Review.findById(id).populate('user', 'name').populate('package', 'title');
      return rv ? { label: `${rv.rating}★ review on ${rv.package?.title || 'a package'}`, sub: `"${(rv.comment || '').slice(0, 80)}" — ${rv.user?.name || ''}`, reviewId: rv._id } : { label: 'Deleted review' };
    }
    if (type === 'agency') {
      const ag = (await Agency.findById(id).populate('user', 'name email isBlocked')) || (await Agency.findOne({ user: id }).populate('user', 'name email isBlocked'));
      return ag ? { label: ag.companyName, sub: ag.user?.email || '', userId: ag.user?._id, blocked: ag.user?.isBlocked } : { label: 'Deleted agency' };
    }
    if (type === 'user') {
      const u = await User.findById(id);
      return u ? { label: u.name, sub: `${u.email} · ${u.role}`, userId: u._id, blocked: u.isBlocked } : { label: 'Deleted user' };
    }
  } catch { /* bad id */ }
  return { label: 'Unknown item' };
}

export const resolveReport = async (id, { status = 'resolved', adminNote = '' }) => {
  if (!['resolved', 'dismissed', 'open'].includes(status)) throw new ApiError(400, 'Invalid status');
  const report = await Report.findByIdAndUpdate(id, { status, adminNote }, { new: true });
  if (!report) throw new ApiError(404, 'Report not found');
  return report;
};

// ───────── REVIEWS ─────────
export const getReviews = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = {};
  if (q.maxRating) filter.rating = { $lte: +q.maxRating }; // e.g. ?maxRating=2 → low ratings
  const [items, total] = await Promise.all([
    Review.find(filter).populate('user', 'name email').populate('package', 'title')
      .sort('-createdAt').skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  return listResult(items, total, page, limit);
};

export const deleteReview = async (id) => {
  const review = await Review.findByIdAndDelete(id);
  if (!review) throw new ApiError(404, 'Review not found');
  const [agg] = await Review.aggregate([{ $match: { package: review.package } }, { $group: { _id: null, avg: { $avg: '$rating' } } }]);
  await Package.findByIdAndUpdate(review.package, { rating: agg ? +agg.avg.toFixed(1) : 0 });
};

// ───────── BOOKING DETAILS ─────────
export const getBookingDetails = async (id) => {
  const booking = await Booking.findById(id)
    .populate('user', 'name email phone')
    .populate('agency', 'name email')
    .populate('package', 'title division durationDays price');
  if (!booking) throw new ApiError(404, 'Booking not found');
  const payments = await Payment.find({ booking: id }).sort('-createdAt');
  return { booking, payments };
};

// ───────── CSV EXPORT ─────────
const csvCell = (v) => {
  if (v === null || v === undefined) return '';
  const s = v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
// ﻿ = BOM so Excel reads ৳ and Bangla text correctly
const toCsv = (header, rows) => '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');

export const exportBookingsCsv = async (q = {}) => {
  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.paymentStatus) filter.paymentStatus = q.paymentStatus;
  const list = await Booking.find(filter)
    .populate('user', 'name email').populate('agency', 'name').populate('package', 'title division')
    .sort('-createdAt');
  return toCsv(
    ['Reference', 'Booked on', 'Traveller', 'Traveller email', 'Package', 'Division', 'Agency', 'Travel date', 'People', 'Total (BDT)', 'Status', 'Payment'],
    list.map((b) => [b.reference, b.createdAt, b.user?.name, b.user?.email, b.package?.title || b.title, b.package?.division,
      b.agency?.name || b.partnerName, b.travelDate, b.people, b.totalPrice, b.status, b.paymentStatus])
  );
};

export const exportPaymentsCsv = async (q = {}) => {
  const filter = q.status ? { status: q.status } : {};
  const list = await Payment.find(filter).populate('user', 'name email').sort('-createdAt');
  return toCsv(
    ['Transaction ID', 'Date', 'Traveller', 'Email', 'Method', 'Amount (BDT)', 'Status', 'Refunded on', 'Refund note'],
    list.map((p) => [p.transactionId, p.createdAt, p.user?.name, p.user?.email, p.method, p.amount, p.status, p.refundedAt, p.refundNote])
  );
};

// ───────── SUPPORT INBOX ─────────
export const getSupportRequests = async (q) => {
  const { page, limit, skip } = paginate(q);
  const filter = q.status ? { status: q.status } : {};
  const [items, total] = await Promise.all([
    SupportRequest.find(filter).populate('user', 'name email phone').sort({ status: 1, priority: -1, createdAt: -1 }).skip(skip).limit(limit),
    SupportRequest.countDocuments(filter),
  ]);
  return listResult(items, total, page, limit);
};

export const replySupport = async (id, { reply = '', status }, adminId) => {
  const allowed = ['Open', 'In progress', 'Resolved', 'Closed'];
  if (status && !allowed.includes(status)) throw new ApiError(400, 'Invalid status');
  const request = await SupportRequest.findById(id);
  if (!request) throw new ApiError(404, 'Support request not found');
  if (reply.trim()) {
    request.reply = reply.trim();
    request.repliedAt = new Date();
    request.repliedBy = adminId;
  }
  if (status) request.status = status;
  else if (reply.trim() && request.status === 'Open') request.status = 'In progress';
  await request.save();
  if (reply.trim() || status === 'Resolved') {
    tell(request.user, {
      title: status === 'Resolved' ? 'Your support request is resolved' : 'Support replied to your request',
      body: reply.trim() || `Your ${request.type} request has been marked resolved.`,
      kind: 'message',
      link: 'support',
    });
  }
  return request.populate('user', 'name email phone');
};

// ───────── PLATFORM SETTINGS ─────────
export const getPlatformSettings = () => getSettings();

export const updatePlatformSettings = async ({ commissionRate }) => {
  const values = {};
  if (commissionRate !== undefined) {
    const rate = Number(commissionRate);
    if (!(rate >= 0 && rate <= 0.5)) throw new ApiError(400, 'Commission must be between 0% and 50%');
    values.commissionRate = Math.round(rate * 1000) / 1000;
  }
  return saveSettings(values);
};
