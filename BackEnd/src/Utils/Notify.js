import Notification from '../Models/Notification.js';

// One place to create a notification. Any module can call it, for example:
//   createNotification(booking.agency, { type: 'booking', title: 'New booking', message: '...', link: '/agency/bookings' });
// It never throws: a failed notification must not break the action that triggered it.
export const createNotification = async (userId, { type = 'system', title, message, link }) => {
  try {
    return await Notification.create({ user: userId, type, title, message, link });
  } catch (err) {
    console.error('Notification failed:', err.message);
    return null;
  }
};
