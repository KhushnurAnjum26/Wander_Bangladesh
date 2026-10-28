import Booking from '../../Models/Booking.js';
import Package from '../../Models/Package.js';
import Review from '../../Models/Review.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import growthPercent from '../../Utils/Growth.js';
import { getMonthRange, getYearRange, getNextDaysRange, MONTH_LABELS } from '../../Utils/DateRange.js';

const ACTIVE = ['pending', 'confirmed'];

// money counts only when the booking is paid and not cancelled
const sumRevenue = async (agencyId, range) => {
  const [row] = await Booking.aggregate([
    { $match: { agency: agencyId, paymentStatus: 'paid', status: { $ne: 'cancelled' }, createdAt: { $gte: range.start, $lt: range.end } } },
    { $group: { _id: null, total: { $sum: '$totalPrice' } } },
  ]);
  return row?.total || 0;
};

const countBookings = (agencyId, range) =>
  Booking.countDocuments({ agency: agencyId, status: { $ne: 'cancelled' }, createdAt: { $gte: range.start, $lt: range.end } });

// reviews are saved per package, so the agency's rating = reviews of the agency's packages
const getRating = async (agencyId) => {
  const packageIds = await Package.find({ agency: agencyId }).distinct('_id');
  if (!packageIds.length) return { rating: 0, reviewCount: 0 };
  const reviews = await Review.find({ package: { $in: packageIds } }).select('rating').lean();
  if (!reviews.length) return { rating: 0, reviewCount: 0 };
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return { rating: Math.round(average * 10) / 10, reviewCount: reviews.length };
};

export const getSummary = async (agencyId) => {
  const thisMonth = getMonthRange(0);
  const lastMonth = getMonthRange(-1);
  const [monthlyRevenue, activeBookings, arrivingThisWeek, newThis, newLast, rating] = await Promise.all([
    sumRevenue(agencyId, thisMonth),
    Booking.countDocuments({ agency: agencyId, status: { $in: ACTIVE } }),
    Booking.countDocuments({ agency: agencyId, status: { $in: ACTIVE }, travelDate: { $gte: getNextDaysRange(7).start, $lt: getNextDaysRange(7).end } }),
    countBookings(agencyId, thisMonth),
    countBookings(agencyId, lastMonth),
    getRating(agencyId),
  ]);
  return {
    monthlyRevenue,
    activeBookings,
    arrivingThisWeek,
    bookingsGrowth: growthPercent(newThis, newLast), // new bookings this month vs last month
    ...rating,
  };
};

export const getRevenueStats = async (agencyId) => {
  const [current, previous] = await Promise.all([
    sumRevenue(agencyId, getMonthRange(0)),
    sumRevenue(agencyId, getMonthRange(-1)),
  ]);
  return { current, previous, growth: growthPercent(current, previous), currency: 'BDT' };
};

// 12 bars for the "Booking performance" chart
export const getBookingStats = async (agencyId, yearInput) => {
  const year = yearInput === undefined ? new Date().getFullYear() : Number(yearInput);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new ApiError(400, 'Invalid year');
  const range = getYearRange(year);

  const bookings = await Booking.find({
    agency: agencyId,
    status: { $ne: 'cancelled' },
    createdAt: { $gte: range.start, $lt: range.end },
  }).select('createdAt totalPrice paymentStatus').lean();

  const months = MONTH_LABELS.map((label, i) => ({ month: i + 1, label, bookings: 0, revenue: 0 }));
  for (const b of bookings) {
    const row = months[new Date(b.createdAt).getMonth()];
    row.bookings += 1;
    if (b.paymentStatus === 'paid') row.revenue += b.totalPrice;
  }
  return { year, months };
};

// newest bookings and reviews mixed into one list
export const getRecentActivity = async (agencyId, limitInput) => {
  const limit = Math.min(Math.max(parseInt(limitInput, 10) || 5, 1), 20);
  const packageIds = await Package.find({ agency: agencyId }).distinct('_id');

  const [bookings, reviews] = await Promise.all([
    Booking.find({ agency: agencyId }).sort('-createdAt').limit(limit)
      .populate('user', 'name').populate('package', 'title'),
    packageIds.length
      ? Review.find({ package: { $in: packageIds } }).sort('-createdAt').limit(limit).populate('package', 'title')
      : [],
  ]);

  const items = [
    ...bookings.map((b) => ({
      type: 'booking',
      title: b.status === 'cancelled' ? `Booking cancelled by ${b.user?.name || 'a traveller'}` : `New booking from ${b.user?.name || 'a traveller'}`,
      meta: `${b.package?.title || 'Experience'} · ${b.people} guest${b.people === 1 ? '' : 's'}`,
      status: b.status,
      refId: b._id,
      createdAt: b.createdAt,
    })),
    ...reviews.map((r) => ({
      type: 'review',
      title: `New ${r.rating}-star review`,
      meta: r.package?.title || 'Experience',
      status: 'review',
      refId: r._id,
      createdAt: r.createdAt,
    })),
  ];
  return items.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
};
