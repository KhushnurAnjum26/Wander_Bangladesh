import Notification from '../../Models/Notification.js';
import { ApiError } from '../../Utils/ApiResponse.js';
import getPagination from '../../Utils/Pagination.js';
import { assertValidId } from '../../Utils/ValidateId.js';

// ?unread=true shows only unread. ?page=1&limit=10
export const listNotifications = async (userId, query) => {
  const { page, limit, skip } = getPagination(query);
  const filter = { user: userId, ...(query.unread === 'true' && { isRead: false }) };
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort('-createdAt').skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);
  return { items, total, unreadCount, page, limit };
};

export const getUnreadCount = async (userId) => ({ count: await Notification.countDocuments({ user: userId, isRead: false }) });

export const markAllRead = async (userId) => {
  const result = await Notification.updateMany({ user: userId, isRead: false }, { isRead: true, readAt: new Date() });
  return { updated: result.modifiedCount };
};

export const markRead = async (userId, id) => {
  assertValidId(id, 'notification id');
  const notification = await Notification.findOneAndUpdate({ _id: id, user: userId }, { isRead: true, readAt: new Date() }, { new: true });
  if (!notification) throw new ApiError(404, 'Notification not found');
  return notification;
};

export const removeNotification = async (userId, id) => {
  assertValidId(id, 'notification id');
  const notification = await Notification.findOneAndDelete({ _id: id, user: userId });
  if (!notification) throw new ApiError(404, 'Notification not found');
};
