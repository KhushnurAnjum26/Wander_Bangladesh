import Booking from '../../Models/Booking.js';
import User from '../../Models/User.js';
import { clampMonths, lastMonths, startOfSeries, fillSeries, percentChange, dhakaMonth } from '../../Utils/MonthSeries.js';

// Groups the agency's bookings by month (Bangladesh time). `extra` adds more fields to the group.
const byMonth = (agencyId, match, since, group) =>
  Booking.aggregate([
    { $match: { agency: agencyId, createdAt: { $gte: since }, ...match } },
    { $addFields: { p: dhakaMonth('$createdAt') } },
    { $group: { _id: { year: '$p.year', month: '$p.month' }, ...group } },
  ]);

// Revenue and number of paid bookings for each of the last N months (?months=12)
export const getRevenue = async (agencyId, { months: rawMonths }) => {
  const months = lastMonths(clampMonths(rawMonths, 12));
  const rows = await byMonth(agencyId, { paymentStatus: 'paid' }, startOfSeries(months), {
    revenue: { $sum: '$totalPrice' },
    bookings: { $sum: 1 },
  });
  const monthly = fillSeries(months, rows, (r) => ({ revenue: r.revenue, bookings: r.bookings }), { revenue: 0, bookings: 0 });

  const totalRevenue = monthly.reduce((sum, m) => sum + m.revenue, 0);
  const totalBookings = monthly.reduce((sum, m) => sum + m.bookings, 0);
  const [previous, current] = monthly.slice(-2).length === 2 ? monthly.slice(-2) : [{ revenue: 0 }, monthly[0]];

  return {
    monthly,
    totalRevenue,
    totalBookings,
    averageBooking: totalBookings ? Math.round(totalRevenue / totalBookings) : 0,
    growthPercent: percentChange(current.revenue, previous.revenue), // this month vs last month
  };
};

// Bookings per month split by status, cancellation rate and the most booked packages (?months=6)
export const getBookingTrends = async (agencyId, { months: rawMonths }) => {
  const months = lastMonths(clampMonths(rawMonths, 6));
  const since = startOfSeries(months);

  const rows = await byMonth(agencyId, {}, since, {
    total: { $sum: 1 },
    pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
    confirmed: { $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] } },
    completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
    cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
  });
  const empty = { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
  const monthly = fillSeries(months, rows, ({ total, pending, confirmed, completed, cancelled }) => ({ total, pending, confirmed, completed, cancelled }), empty);

  const total = monthly.reduce((sum, m) => sum + m.total, 0);
  const cancelled = monthly.reduce((sum, m) => sum + m.cancelled, 0);
  const completed = monthly.reduce((sum, m) => sum + m.completed, 0);
  const [previous, current] = monthly.slice(-2).length === 2 ? monthly.slice(-2) : [{ total: 0 }, monthly[0]];

  const topPackages = await Booking.aggregate([
    { $match: { agency: agencyId, createdAt: { $gte: since }, status: { $ne: 'cancelled' } } },
    { $group: { _id: '$package', bookings: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } },
    { $sort: { bookings: -1 } },
    { $limit: 5 },
    { $lookup: { from: 'packages', localField: '_id', foreignField: '_id', as: 'package' } },
    { $project: { _id: 0, packageId: '$_id', title: { $arrayElemAt: ['$package.title', 0] }, bookings: 1, revenue: 1 } },
  ]);

  return {
    monthly,
    totalBookings: total,
    cancellationRate: total ? Math.round((cancelled / total) * 1000) / 10 : 0,
    completionRate: total ? Math.round((completed / total) * 1000) / 10 : 0,
    growthPercent: percentChange(current.total, previous.total),
    topPackages,
  };
};

// Who books with this agency: new vs repeat customers, average booking, best customers
export const getCustomerAnalytics = async (agencyId) => {
  const customers = await Booking.aggregate([
    { $match: { agency: agencyId, status: { $ne: 'cancelled' } } },
    { $group: { _id: '$user', bookings: { $sum: 1 }, spent: { $sum: '$totalPrice' }, firstBooking: { $min: '$createdAt' }, lastBooking: { $max: '$createdAt' } } },
  ]);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const totalBookings = customers.reduce((sum, c) => sum + c.bookings, 0);
  const totalSpent = customers.reduce((sum, c) => sum + c.spent, 0);
  const repeat = customers.filter((c) => c.bookings > 1).length;

  const best = [...customers].sort((a, b) => b.spent - a.spent).slice(0, 5);
  const users = await User.find({ _id: { $in: best.map((c) => c._id) } }).select('name email');
  const topCustomers = best.map((c) => {
    const u = users.find((x) => x._id.equals(c._id));
    return { userId: c._id, name: u?.name ?? 'Unknown', email: u?.email ?? '', bookings: c.bookings, spent: c.spent, lastBooking: c.lastBooking };
  });

  return {
    totalCustomers: customers.length,
    newThisMonth: customers.filter((c) => c.firstBooking >= monthStart).length,
    repeatCustomers: repeat,
    repeatRate: customers.length ? Math.round((repeat / customers.length) * 1000) / 10 : 0,
    averageBookingValue: totalBookings ? Math.round(totalSpent / totalBookings) : 0,
    topCustomers,
  };
};
