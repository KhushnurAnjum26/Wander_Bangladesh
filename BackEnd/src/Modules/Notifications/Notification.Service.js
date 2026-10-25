import { Notification } from "../../Models/Notification.js";
import { assertObjectId } from "../../Utils/Helpers.js";

const serialize = (n) => ({
  id: String(n._id), title: n.title, body: n.body, kind: n.kind, link: n.link, read: n.isRead, createdAt: n.createdAt
});

/** Used by other modules to push a notification to a traveller. */
export const notify = (userId, { title, body = "", kind = "info", link = "" }) =>
  Notification.create({ user: userId, title, body, kind, link });

export async function list(userId) {
  const rows = await Notification.find({ user: userId }).sort({ createdAt: -1, _id: -1 }).limit(100);
  return { notifications: rows.map(serialize), unread: rows.filter((r) => !r.isRead).length };
}

export const markAllRead = (userId) => Notification.updateMany({ user: userId, isRead: false }, { isRead: true });

export const markRead = (userId, id) =>
  Notification.updateOne({ _id: assertObjectId(id), user: userId }, { isRead: true });
