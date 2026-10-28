import { Notification } from '../Models/Notification.js';

// One place to create a notification. It never throws:
// a failed notification must not break the action that triggered it.
export const createNotification = async (userId, { type = 'system', title, message = '', link = '' }) => {
  try {
    return await Notification.create({ user: userId, kind: type, title, body: message, link });
  } catch (err) {
    console.error('Notification failed:', err.message);
    return null;
  }
};