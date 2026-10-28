import Booking from '../../Models/Booking.js';
import Package from '../../Models/Package.js';
import User from '../../Models/User.js';
import Payment from '../../Models/Payment.js';
import { PaymentMethod } from '../../Models/PaymentMethod.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import { divisionName, estimateTotal } from '../../Utils/Catalog.js';
import { assertObjectId, daysBetweenInclusive, daysUntil, refCode, todayStr } from '../../Utils/Helpers.js';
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
const PROGRESS = { Planning: 38, Confirmed: 72, Completed: 100, Cancelled: 0 };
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
    days: daysBetweenInclusive(o.startDate, o.endDate || o.startDate),
    divisionNames: (o.divisions || []).map(divisionName),
    partner: o.partnerName || '',
    progress: PROGRESS[UI_STATUS[o.status] || o.status] ?? 0,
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


/* ============================================================
   Traveller journeys (used by /api/bookings and the Traveller dashboard)
   Restored from the original traveller module that was lost in the merge.
   ============================================================ */

const getOwned = async (userId, id) => {
  const b = await Booking.findOne({ _id: assertObjectId(id, 'Journey not found.'), $or: [{ traveller: userId }, { user: userId }] });
  if (!b) throw new ApiError(404, 'Journey not found.');
  return b;
};

export async function list(userId, status) {
  await syncCompleted(userId);
  const filter = { $or: [{ traveller: userId }, { user: userId }] };
  const rows = await Booking.find(filter).sort({ startDate: -1 });
  let bookings = rows.map(serializeBooking);
  if (status) bookings = bookings.filter((b) => b.status === String(status));
  return { bookings };
}

export async function create(user, d) {
  if (d.startDate < todayStr()) {
    throw new ApiError(422, "Start date can't be in the past.", { startDate: 'Choose today or a future date' });
  }
  const total = estimateTotal({ divisions: d.divisions, travelers: d.travelers, days: daysBetweenInclusive(d.startDate, d.endDate) });
  const b = await Booking.create({ ...d, traveller: user._id, user: user._id, status: 'Planning', reference: refCode('BD'), totalBdt: total, totalPrice: total });
  await notify(user._id, {
    title: 'Journey created',
    body: `${d.title} is saved as a plan. Confirm it to secure your dates.`,
    kind: 'journey',
    link: `journey:${b._id}`
  });
  return { booking: serializeBooking(b) };
}

export async function get(userId, id) {
  await syncCompleted(userId);
  const b = await getOwned(userId, id);
  const tx = await Payment.find({ traveller: userId, booking: b._id }).sort({ createdAt: -1 });
  const ui = serializeBooking(b);
  const timeline = [
    { label: 'Journey created', done: true, at: b.createdAt },
    { label: 'Payment confirmed', done: ui.paidBdt > 0 },
    { label: 'Partner accepted', done: ['Confirmed', 'Completed'].includes(ui.status) },
    { label: 'Travel documents ready', done: ui.status === 'Completed' || (ui.status === 'Confirmed' && daysUntil(ui.startDate) <= 2) }
  ];
  return {
    booking: ui,
    transactions: tx.map((t) => ({ id: String(t._id), reference: t.reference, title: t.title, type: t.type, amount: t.amount, status: t.status, createdAt: t.createdAt })),
    timeline
  };
}

export async function update(userId, id, d) {
  const b = await getOwned(userId, id);
  if (b.status !== 'Planning') throw new ApiError(409, 'Only journeys in the planning stage can be edited.');
  const next = {
    title: d.title ?? b.title,
    startDate: d.startDate ?? b.startDate,
    endDate: d.endDate ?? b.endDate,
    travelers: d.travelers ?? b.travelers,
    startPoint: d.startPoint ?? b.startPoint,
    interests: d.interests ?? b.interests,
    divisions: d.divisions ?? b.divisions
  };
  if (next.endDate < next.startDate) throw new ApiError(422, 'End date must be on or after the start date.', { endDate: 'Before start date' });
  if (next.startDate < todayStr()) throw new ApiError(422, "Start date can't be in the past.", { startDate: 'Choose today or a future date' });
  next.totalBdt = estimateTotal({ divisions: next.divisions, travelers: next.travelers, days: daysBetweenInclusive(next.startDate, next.endDate) });
  next.totalPrice = next.totalBdt;
  next.people = next.travelers;
  next.travelDate = new Date(next.startDate);
  const updated = await Booking.findOneAndUpdate({ _id: b._id, status: 'Planning' }, next, { new: true });
  if (!updated) throw new ApiError(409, 'Only journeys in the planning stage can be edited.');
  return { booking: serializeBooking(updated) };
}

/** Confirm + pay with travel credits and/or a saved method (simulated payment). */
export async function confirm(userId, id, { useCredits, methodId }) {
  const b = await getOwned(userId, id);
  if (b.status !== 'Planning') throw new ApiError(409, `This journey is already ${String(b.status).toLowerCase()}.`);
  if (b.startDate < todayStr()) throw new ApiError(409, 'The start date has passed. Edit the dates before confirming.');

  const total = b.totalBdt;
  const user = await User.findById(userId);
  const fromCredits = useCredits ? Math.min(user.credits, total) : 0;
  const remainder = total - fromCredits;

  let method = null;
  if (remainder > 0) {
    if (!methodId) throw new ApiError(402, `Add a payment method to cover the remaining ৳${remainder.toLocaleString('en-US')}.`);
    method = await PaymentMethod.findOne({ _id: assertObjectId(methodId, 'Payment method not found.'), user: userId });
    if (!method) throw new ApiError(404, 'Payment method not found.');
  }

  const claimed = await Booking.findOneAndUpdate(
    { _id: b._id, status: 'Planning' },
    { status: 'Confirmed', paidBdt: total, paymentStatus: 'paid', partnerName: b.partnerName || 'Bengal Trails Bangladesh' },
    { new: true }
  );
  if (!claimed) throw new ApiError(409, 'This journey was just confirmed or changed. Please refresh.');

  const revert = () => Booking.updateOne({ _id: b._id }, { status: 'Planning', paidBdt: 0, paymentStatus: 'unpaid', partnerName: b.partnerName });

  try {
    if (fromCredits > 0) {
      const debited = await User.findOneAndUpdate({ _id: userId, credits: { $gte: fromCredits } }, { $inc: { credits: -fromCredits } });
      if (!debited) {
        await revert();
        throw new ApiError(402, 'Your travel credits changed. Please try again.');
      }
    }
    const methodLabel = [fromCredits > 0 ? 'Travel credits' : null, method ? `${method.label} ···· ${method.last4}` : null].filter(Boolean).join(' + ');
    try {
      await Payment.create({ traveller: userId, user: userId, booking: b._id, reference: refCode('TX'), title: b.title, type: 'payment', amount: -total, status: 'Completed', methodLabel });
    } catch (err) {
      if (fromCredits > 0) await User.updateOne({ _id: userId }, { $inc: { credits: fromCredits } });
      await revert();
      throw err;
    }
  } catch (err) {
    if (!(err instanceof ApiError)) await revert();
    throw err;
  }

  await notify(userId, { title: 'Booking confirmed', body: `${b.title} is confirmed for ${b.startDate}.`, kind: 'booking', link: `journey:${b._id}` });
  return { booking: serializeBooking(claimed) };
}

/** Full credit refund if >= 7 days before departure, otherwise 50%. */
export async function cancel(userId, id) {
  const existing = await getOwned(userId, id);
  if (['Completed', 'Cancelled', 'completed', 'cancelled'].includes(existing.status)) throw new ApiError(409, `This journey is already ${String(existing.status).toLowerCase()}.`);
  const before = await Booking.findOneAndUpdate(
    { _id: existing._id, status: { $in: ['Planning', 'Confirmed', 'pending', 'confirmed'] } },
    { status: 'Cancelled' },
    { new: false }
  );
  if (!before) throw new ApiError(409, 'This journey was just changed. Please refresh.');

  let refund = 0;
  if (['Confirmed', 'confirmed'].includes(before.status) && before.paidBdt > 0) {
    refund = daysUntil(before.startDate) >= 7 ? before.paidBdt : Math.floor(before.paidBdt / 2);
  }
  if (refund > 0) {
    await User.updateOne({ _id: userId }, { $inc: { credits: refund } });
    await Payment.create({
      traveller: userId, user: userId, booking: before._id, reference: refCode('TX'), title: `Refund · ${before.title}`,
      type: 'refund', amount: refund, status: 'Completed', methodLabel: 'Travel credits'
    });
  }
  await notify(userId, {
    title: 'Journey cancelled',
    body: refund > 0 ? `৳${refund.toLocaleString('en-US')} was returned to your travel credits.` : `${before.title} was cancelled.`,
    kind: 'journey',
    link: `journey:${before._id}`
  });
  return { booking: serializeBooking(await Booking.findById(before._id)), refundBdt: refund };
}

export async function remove(userId, id) {
  const b = await getOwned(userId, id);
  if (!['Planning', 'Cancelled', 'pending', 'cancelled'].includes(b.status)) throw new ApiError(409, 'Cancel this journey before deleting it.');
  await Booking.deleteOne({ _id: b._id });
  return { deleted: true };
}

export async function itineraryText(userId, id) {
  const j = serializeBooking(await getOwned(userId, id));
  const lines = [
    'EXPLORE BANGLADESH - ITINERARY', '==============================',
    `Reference : ${j.reference}`, `Journey   : ${j.title}`, `Status    : ${j.status}`,
    `Dates     : ${j.startDate} to ${j.endDate} (${j.days} days)`, `Travellers: ${j.travelers}`,
    `Start     : ${j.startPoint || '-'}`, `Interests : ${j.interests.join(', ') || '-'}`,
    `Total     : BDT ${j.totalBdt.toLocaleString('en-US')}`, '', 'Route', '-----'
  ];
  const divs = j.divisions.length ? j.divisions : [];
  const per = Math.max(1, Math.floor(j.days / Math.max(divs.length, 1)));
  let day = 1;
  divs.forEach((divId, i) => {
    const last = i === divs.length - 1;
    const end = last ? j.days : Math.min(j.days, day + per - 1);
    lines.push(`Day ${day}${end > day ? `-${end}` : ''}: ${divisionName(divId)}`);
    day = end + 1;
  });
  return { filename: `itinerary-${j.reference}.txt`, text: lines.join('\n') + '\n' };
}
