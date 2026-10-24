import mongoose from 'mongoose';
import Booking from '../../Models/Booking.js';
import Payment from '../../Models/Payment.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination, { paginated } from '../../Utils/Pagination.js';

const STATUSES = ['initiated', 'success', 'failed', 'refunded'];

// a payment belongs to an agency through its booking
const ownBookingIds = (agencyId) => Booking.find({ agency: agencyId }).distinct('_id');

const withDetails = (query) =>
  query
    .populate({ path: 'booking', select: 'package totalPrice travelDate status', populate: { path: 'package', select: 'title' } })
    .populate('user', 'name email');

export const listPayments = async (agencyId, query) => {
  const paging = getPagination(query);
  const filter = { booking: { $in: await ownBookingIds(agencyId) } };
  if (query.status) {
    if (!STATUSES.includes(query.status)) throw new ApiError(400, 'Invalid status filter');
    filter.status = query.status;
  }
  const [items, total] = await Promise.all([
    withDetails(Payment.find(filter).sort('-createdAt').skip(paging.skip).limit(paging.limit)),
    Payment.countDocuments(filter),
  ]);
  return paginated(items, total, paging);
};

// total earnings and pending amount (read-only: the agency can never change a payment)
export const getPaymentSummary = async (agencyId) => {
  const payments = await Payment.find({ booking: { $in: await ownBookingIds(agencyId) } }).select('amount status').lean();

  const total = { success: 0, initiated: 0, failed: 0, refunded: 0 };
  const counts = { success: 0, initiated: 0, failed: 0, refunded: 0 };
  for (const p of payments) {
    total[p.status] += p.amount;
    counts[p.status] += 1;
  }
  return {
    totalEarnings: total.success,
    pendingAmount: total.initiated,
    refundedAmount: total.refunded,
    counts,
    currency: 'BDT',
  };
};

const findOwnPayment = async (agencyId, id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid payment id');
  const payment = await withDetails(Payment.findOne({ _id: id, booking: { $in: await ownBookingIds(agencyId) } }));
  if (!payment) throw new ApiError(404, 'Payment not found');
  return payment;
};

export const getPayment = (agencyId, id) => findOwnPayment(agencyId, id);

export const getPaymentStatus = async (agencyId, id) => {
  const p = await findOwnPayment(agencyId, id);
  return { id: p._id, transactionId: p.transactionId, status: p.status, updatedAt: p.updatedAt };
};
