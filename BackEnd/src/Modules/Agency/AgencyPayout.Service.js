import mongoose from 'mongoose';
import Payment from '../../Models/Payment.js';
import Booking from '../../Models/Booking.js';
import Payout from '../../Models/Payout.js';
import { PayoutAccount } from '../../Models/PayoutAccount.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination, { paginated } from '../../Utils/Pagination.js';
import { createNotification } from '../../Utils/Notify.js';

// Set in .env (BDT). Defaults: a flat fee of 100 and a minimum cash-out of 500.
const FEE = Math.max(Number(process.env.PAYOUT_FEE_BDT ?? 100) || 0, 0);
const MIN_AMOUNT = Math.max(Number(process.env.PAYOUT_MIN_BDT ?? 500) || 1, 1);

// money that is already taken: waiting, being processed or paid out (rejected money comes back)
const RESERVED = ['pending', 'processing', 'paid'];

const sum = async (match) => {
  const [row] = await Payout.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
  return row?.total ?? 0;
};

const earned = async (agencyId) => {
  const bookingIds = await Booking.find({ agency: agencyId }).distinct('_id');
  const [row] = await Payment.aggregate([
    { $match: { booking: { $in: bookingIds }, status: 'success' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  return row?.total ?? 0;
};

// available = successful payments - money already cashed out or waiting to be
export const getPayoutSummary = async (agencyId) => {
  const id = new mongoose.Types.ObjectId(agencyId);
  const [totalEarnings, reserved, pending, paid] = await Promise.all([
    earned(agencyId),
    sum({ agency: id, status: { $in: RESERVED } }),
    sum({ agency: id, status: { $in: ['pending', 'processing'] } }),
    sum({ agency: id, status: 'paid' }),
  ]);
  return { totalEarnings, available: Math.max(totalEarnings - reserved, 0), pending, paidOut: paid, fee: FEE, minAmount: MIN_AMOUNT, currency: 'BDT' };
};

export const listPayouts = async (agencyId, query) => {
  const paging = getPagination(query);
  const filter = { agency: agencyId };
  const [items, total] = await Promise.all([
    Payout.find(filter).sort('-createdAt').skip(paging.skip).limit(paging.limit),
    Payout.countDocuments(filter),
  ]);
  return paginated(items, total, paging);
};

// body: { amount, methodId }
export const requestPayout = async (user, { amount: rawAmount, methodId } = {}) => {
  const amount = Number(rawAmount);
  if (!Number.isInteger(amount) || amount <= 0) throw new ApiError(400, 'Enter a whole amount in BDT');
  if (amount < MIN_AMOUNT) throw new ApiError(400, `The minimum cash-out is ৳${MIN_AMOUNT}`);
  if (amount <= FEE) throw new ApiError(400, 'The amount must be more than the transfer fee');
  if (!mongoose.isValidObjectId(methodId)) throw new ApiError(400, 'Choose where to send the money');

  const method = await PayoutAccount.findOne({ _id: methodId, agency: user._id });
  if (!method) throw new ApiError(404, 'Payout account not found');

  const before = await getPayoutSummary(user._id);
  if (amount > before.available) throw new ApiError(409, `You can cash out up to ৳${before.available}`);

  const payout = await Payout.create({
    agency: user._id,
    reference: `PO-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`,
    amount, fee: FEE, netAmount: amount - FEE,
    method: method._id, methodLabel: method.label, methodLast4: method.last4,
  });

  // two requests sent at the same moment could both pass the check above: if more money is now
  // reserved than the agency has earned, undo this one
  const [totalEarned, totalReserved] = await Promise.all([
    earned(user._id),
    sum({ agency: new mongoose.Types.ObjectId(user._id), status: { $in: RESERVED } }),
  ]);
  if (totalReserved > totalEarned) {
    await payout.deleteOne();
    throw new ApiError(409, 'Your balance changed. Please try again.');
  }

  createNotification(user._id, { type: 'payment', title: 'Cash-out requested', message: `৳${amount} to ${method.label} ···· ${method.last4} (${payout.reference})`, link: '/agency/payments' });
  return payout;
};
