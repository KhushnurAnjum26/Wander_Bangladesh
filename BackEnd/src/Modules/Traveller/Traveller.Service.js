import { User } from "../../Models/User.js";
import { Booking } from "../../Models/Booking.js";
import { Payment } from "../../Models/Payment.js";
import { Conversation } from "../../Models/Conversation.js";
import { Notification } from "../../Models/Notification.js";
import { SavedPlace } from "../../Models/SavedPlace.js";
import { places } from "../../Utils/Catalog.js";
import { escapeRegex, todayStr } from "../../Utils/Helpers.js";
import { OPTIONS } from "../../Validators/Traveller.Validator.js";
import { serializeBooking, syncCompleted } from "../Bookings/Bookings.Service.js";

/* ---------------- Overview ---------------- */
export async function overview(userId) {
  await syncCompleted(userId);
  const bookings = (await Booking.find({ traveller: userId }).sort({ startDate: 1 })).map(serializeBooking);
  const today = todayStr();
  const upcoming = bookings.filter((j) => ["Planning", "Confirmed"].includes(j.status) && j.endDate >= today);
  const next = upcoming[0];
  const nextIn = next ? Math.round((Date.parse(next.startDate) - Date.parse(today)) / 86400000) : null;
  const saved = await SavedPlace.find({ user: userId }).select("divisionId");
  const user = await User.findById(userId).select("credits");
  const notifs = await Notification.find({ user: userId }).sort({ createdAt: -1, _id: -1 }).limit(5);
  const convs = await Conversation.find({ user: userId }).select("messages");

  return {
    metrics: {
      upcomingTrips: upcoming.length,
      nextTripInDays: nextIn,
      savedPlaces: saved.length,
      savedDivisions: new Set(saved.map((s) => s.divisionId)).size,
      credits: user.credits
    },
    bookings: upcoming.slice(0, 4),
    activity: notifs.map((n) => ({ title: n.title, meta: n.body, kind: n.kind, link: n.link, at: n.createdAt })),
    unreadMessages: convs.reduce((n, c) => n + c.messages.filter((m) => m.sender !== "traveler" && !m.isRead).length, 0),
    unreadNotifications: await Notification.countDocuments({ user: userId, isRead: false })
  };
}

/* ---------------- Preferences ---------------- */
const serializePrefs = (p = {}) => ({
  interests: p.interests ?? [],
  pace: p.pace ?? "Balanced",
  stay: p.stay ?? "Boutique lodges",
  groupSize: p.groupSize ?? "Couple",
  budget: p.budget ?? "Comfort",
  notifications: p.notifications ?? true,
  options: OPTIONS
});

export const getPreferences = (user) => ({ preferences: serializePrefs(user.preferences) });

export async function savePreferences(user, d) {
  const cur = serializePrefs(user.preferences);
  delete cur.options;
  user.preferences = { ...cur, ...d };
  await user.save();
  return { preferences: serializePrefs(user.preferences) };
}

/* ---------------- Search ---------------- */
export async function search(userId, q) {
  if (q.length < 2) return { results: [] };
  const rx = new RegExp(escapeRegex(q), "i");
  const results = [];

  (await Booking.find({ traveller: userId, $or: [{ title: rx }, { reference: rx }] }).limit(8))
    .forEach((b) => results.push({ group: "Journeys", title: b.title, meta: `${b.reference} · ${b.startDate}`, link: `journey:${b._id}` }));
  (await Payment.find({ traveller: userId, $or: [{ title: rx }, { reference: rx }] }).limit(8))
    .forEach((t) => results.push({ group: "Payments", title: t.title, meta: `${t.reference} · ${t.status}`, link: `tx:${t._id}` }));
  (await Conversation.find({ user: userId, $or: [{ subject: rx }, { counterparty: rx }] }).limit(8))
    .forEach((c) => results.push({ group: "Messages", title: c.subject, meta: c.counterparty, link: `thread:${c._id}` }));
  places
    .filter((p) => rx.test(p.name) || rx.test(p.divisionName))
    .slice(0, 8)
    .forEach((p) => results.push({ group: "Places", title: p.name, meta: `${p.divisionName} · ${p.type}`, link: `place:${p.divisionId}` }));

  return { results };
}
