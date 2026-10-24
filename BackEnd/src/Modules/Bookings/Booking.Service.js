import { Booking } from "../../Models/Booking.js";
import { User } from "../../Models/User.js";
import { Payment } from "../../Models/Payment.js";
import { PaymentMethod } from "../../Models/PaymentMethod.js";
import { ApiError } from "../../Utils/ApiError.js";
import { divisionName, estimateTotal } from "../../Utils/Catalog.js";
import { assertObjectId, daysBetweenInclusive, daysUntil, refCode, todayStr } from "../../Utils/Helpers.js";
import { notify } from "../Notifications/Notifications.Service.js";

const PROGRESS = { Planning: 38, Confirmed: 72, Completed: 100, Cancelled: 0 };

export const serializeBooking = (b) => ({
  id: String(b._id),
  reference: b.reference,
  title: b.title,
  startDate: b.startDate,
  endDate: b.endDate,
  days: daysBetweenInclusive(b.startDate, b.endDate),
  travelers: b.travelers,
  startPoint: b.startPoint,
  interests: b.interests,
  divisions: b.divisions,
  divisionNames: b.divisions.map(divisionName),
  status: b.status,
  totalBdt: b.totalBdt,
  paidBdt: b.paidBdt,
  partner: b.partnerName,
  progress: PROGRESS[b.status] ?? 0,
  createdAt: b.createdAt
});

/** Confirmed trips whose end date has passed become Completed. */
export const syncCompleted = (userId) =>
  Booking.updateMany({ traveller: userId, status: "Confirmed", endDate: { $lt: todayStr() } }, { status: "Completed" });

const getOwned = async (userId, id) => {
  const b = await Booking.findOne({ _id: assertObjectId(id, "Journey not found."), traveller: userId });
  if (!b) throw new ApiError(404, "Journey not found.");
  return b;
};

export async function list(userId, status) {
  await syncCompleted(userId);
  const filter = { traveller: userId };
  if (status) filter.status = String(status);
  const rows = await Booking.find(filter).sort({ startDate: -1 });
  return { bookings: rows.map(serializeBooking) };
}

export async function create(user, d) {
  if (d.startDate < todayStr()) {
    throw new ApiError(422, "Start date can't be in the past.", { startDate: "Choose today or a future date" });
  }
  const total = estimateTotal({ divisions: d.divisions, travelers: d.travelers, days: daysBetweenInclusive(d.startDate, d.endDate) });
  const b = await Booking.create({ ...d, traveller: user._id, reference: refCode("BD"), totalBdt: total });
  await notify(user._id, {
    title: "Journey created",
    body: `${d.title} is saved as a plan. Confirm it to secure your dates.`,
    kind: "journey",
    link: `journey:${b._id}`
  });
  return { booking: serializeBooking(b) };
}

export async function get(userId, id) {
  await syncCompleted(userId);
  const b = await getOwned(userId, id);
  const tx = await Payment.find({ traveller: userId, booking: b._id }).sort({ createdAt: -1 });
  const timeline = [
    { label: "Journey created", done: true, at: b.createdAt },
    { label: "Payment confirmed", done: b.paidBdt > 0 },
    { label: "Partner accepted", done: ["Confirmed", "Completed"].includes(b.status) },
    { label: "Travel documents ready", done: b.status === "Completed" || (b.status === "Confirmed" && daysUntil(b.startDate) <= 2) }
  ];
  return {
    booking: serializeBooking(b),
    transactions: tx.map((t) => ({ id: String(t._id), reference: t.reference, title: t.title, type: t.type, amount: t.amount, status: t.status, createdAt: t.createdAt })),
    timeline
  };
}

export async function update(userId, id, d) {
  const b = await getOwned(userId, id);
  if (b.status !== "Planning") throw new ApiError(409, "Only journeys in the planning stage can be edited.");
  const next = {
    title: d.title ?? b.title,
    startDate: d.startDate ?? b.startDate,
    endDate: d.endDate ?? b.endDate,
    travelers: d.travelers ?? b.travelers,
    startPoint: d.startPoint ?? b.startPoint,
    interests: d.interests ?? b.interests,
    divisions: d.divisions ?? b.divisions
  };
  if (next.endDate < next.startDate) throw new ApiError(422, "End date must be on or after the start date.", { endDate: "Before start date" });
  if (next.startDate < todayStr()) throw new ApiError(422, "Start date can't be in the past.", { startDate: "Choose today or a future date" });
  next.totalBdt = estimateTotal({ divisions: next.divisions, travelers: next.travelers, days: daysBetweenInclusive(next.startDate, next.endDate) });
  // Only edit while still Planning (guards against a concurrent confirm).
  const updated = await Booking.findOneAndUpdate({ _id: b._id, status: "Planning" }, next, { new: true });
  if (!updated) throw new ApiError(409, "Only journeys in the planning stage can be edited.");
  return { booking: serializeBooking(updated) };
}

/**
 * Confirm + pay. Payment is simulated - plug a real gateway in here.
 * No multi-document DB transaction is needed (works on a standalone MongoDB): the booking is claimed
 * atomically first, credits are debited with a balance guard, and failures are compensated.
 */
export async function confirm(userId, id, { useCredits, methodId }) {
  const b = await getOwned(userId, id);
  if (b.status !== "Planning") throw new ApiError(409, `This journey is already ${b.status.toLowerCase()}.`);
  if (b.startDate < todayStr()) throw new ApiError(409, "The start date has passed. Edit the dates before confirming.");

  const total = b.totalBdt;
  const user = await User.findById(userId);
  const fromCredits = useCredits ? Math.min(user.credits, total) : 0;
  const remainder = total - fromCredits;

  let method = null;
  if (remainder > 0) {
    if (!methodId) throw new ApiError(402, `Add a payment method to cover the remaining ৳${remainder.toLocaleString("en-US")}.`);
    method = await PaymentMethod.findOne({ _id: assertObjectId(methodId, "Payment method not found."), user: userId });
    if (!method) throw new ApiError(404, "Payment method not found.");
  }

  // 1) Claim the booking - only one concurrent request can win this.
  const claimed = await Booking.findOneAndUpdate(
    { _id: b._id, traveller: userId, status: "Planning" },
    { status: "Confirmed", paidBdt: total, partnerName: b.partnerName || "Bengal Trails Bangladesh" },
    { new: true }
  );
  if (!claimed) throw new ApiError(409, "This journey was just confirmed or changed. Please refresh.");

  const revert = () => Booking.updateOne({ _id: b._id }, { status: "Planning", paidBdt: 0, partnerName: b.partnerName });

  try {
    // 2) Debit credits only if the balance still covers it.
    if (fromCredits > 0) {
      const debited = await User.findOneAndUpdate({ _id: userId, credits: { $gte: fromCredits } }, { $inc: { credits: -fromCredits } });
      if (!debited) {
        await revert();
        throw new ApiError(402, "Your travel credits changed. Please try again.");
      }
    }
    // 3) Record the payment.
    const methodLabel = [fromCredits > 0 ? "Travel credits" : null, method ? `${method.label} ···· ${method.last4}` : null]
      .filter(Boolean).join(" + ");
    try {
      await Payment.create({ traveller: userId, booking: b._id, reference: refCode("TX"), title: b.title, type: "payment", amount: -total, methodLabel });
    } catch (err) {
      if (fromCredits > 0) await User.updateOne({ _id: userId }, { $inc: { credits: fromCredits } });
      await revert();
      throw err;
    }
  } catch (err) {
    // Anything unexpected after the claim: make sure the booking isn't left half-confirmed.
    if (!(err instanceof ApiError)) await revert();
    throw err;
  }

  await notify(userId, { title: "Booking confirmed", body: `${b.title} is confirmed for ${b.startDate}.`, kind: "booking", link: `journey:${b._id}` });
  return { booking: serializeBooking(claimed) };
}

/** Cancel. Full credit refund if >= 7 days before departure, otherwise 50%. */
export async function cancel(userId, id) {
  const existing = await getOwned(userId, id);
  if (["Completed", "Cancelled"].includes(existing.status)) throw new ApiError(409, `This journey is already ${existing.status.toLowerCase()}.`);
  // Atomically flip to Cancelled; the returned (pre-update) doc tells us what was paid.
  const before = await Booking.findOneAndUpdate(
    { _id: existing._id, traveller: userId, status: { $in: ["Planning", "Confirmed"] } },
    { status: "Cancelled" },
    { new: false }
  );
  if (!before) throw new ApiError(409, "This journey was just changed. Please refresh.");

  let refund = 0;
  if (before.status === "Confirmed" && before.paidBdt > 0) {
    refund = daysUntil(before.startDate) >= 7 ? before.paidBdt : Math.floor(before.paidBdt / 2);
  }
  if (refund > 0) {
    await User.updateOne({ _id: userId }, { $inc: { credits: refund } });
    await Payment.create({
      traveller: userId, booking: before._id, reference: refCode("TX"), title: `Refund · ${before.title}`,
      type: "refund", amount: refund, methodLabel: "Travel credits"
    });
  }
  await notify(userId, {
    title: "Journey cancelled",
    body: refund > 0 ? `৳${refund.toLocaleString("en-US")} was returned to your travel credits.` : `${before.title} was cancelled.`,
    kind: "journey",
    link: `journey:${before._id}`
  });
  return { booking: serializeBooking(await Booking.findById(before._id)), refundBdt: refund };
}

export async function remove(userId, id) {
  const b = await getOwned(userId, id);
  if (b.status !== "Planning" && b.status !== "Cancelled") throw new ApiError(409, "Cancel this journey before deleting it.");
  await Booking.deleteOne({ _id: b._id });
  return { deleted: true };
}

export async function itineraryText(userId, id) {
  const j = serializeBooking(await getOwned(userId, id));
  const lines = [
    `EXPLORE BANGLADESH - ITINERARY`, `==============================`,
    `Reference : ${j.reference}`, `Journey   : ${j.title}`, `Status    : ${j.status}`,
    `Dates     : ${j.startDate} to ${j.endDate} (${j.days} days)`, `Travellers: ${j.travelers}`,
    `Start     : ${j.startPoint || "-"}`, `Interests : ${j.interests.join(", ") || "-"}`,
    `Total     : BDT ${j.totalBdt.toLocaleString("en-US")}`, ``, `Route`, `-----`
  ];
  const per = Math.max(1, Math.floor(j.days / j.divisions.length));
  let day = 1;
  j.divisions.forEach((divId, i) => {
    const last = i === j.divisions.length - 1;
    const end = last ? j.days : Math.min(j.days, day + per - 1);
    lines.push(`Day ${day}${end > day ? `-${end}` : ""}: ${divisionName(divId)}`);
    day = end + 1;
  });
  return { filename: `itinerary-${j.reference}.txt`, text: lines.join("\n") + "\n" };
}
