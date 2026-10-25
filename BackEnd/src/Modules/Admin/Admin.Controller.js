import * as S from './Admin.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

// Dashboard
export const stats = wrap(async (req, res) => sendSuccess(res, await S.getStats()));

// Users
export const users = wrap(async (req, res) => sendSuccess(res, await S.getUsers(req.query)));
export const user = wrap(async (req, res) => sendSuccess(res, await S.getUserById(req.params.id)));
export const createUser = wrap(async (req, res) => sendSuccess(res, await S.createUser(req.body), 'Account created', 201));
export const changeRole = wrap(async (req, res) => sendSuccess(res, await S.updateUserRole(req.params.id, req.body.role, req.user._id), 'Role updated'));
export const block = wrap(async (req, res) => sendSuccess(res, await S.setBlocked(req.params.id, true, req.user._id), 'User blocked'));
export const unblock = wrap(async (req, res) => sendSuccess(res, await S.setBlocked(req.params.id, false, req.user._id), 'User unblocked'));
export const removeUser = wrap(async (req, res) => { await S.deleteUser(req.params.id, req.user._id); sendSuccess(res, null, 'User deleted'); });

// Agencies
export const agencies = wrap(async (req, res) => sendSuccess(res, await S.getAgencies(req.query)));
export const approve = wrap(async (req, res) => sendSuccess(res, await S.approveAgency(req.params.id), 'Agency approved'));
export const reject = wrap(async (req, res) => sendSuccess(res, await S.rejectAgency(req.params.id, req.body.reason), 'Agency rejected'));
export const earnings = wrap(async (req, res) => sendSuccess(res, await S.getAgencyEarnings()));

// Packages
export const packages = wrap(async (req, res) => sendSuccess(res, await S.getPackages(req.query)));
export const togglePkg = wrap(async (req, res) => sendSuccess(res, await S.togglePackage(req.params.id), 'Package status changed'));
export const removePkg = wrap(async (req, res) => { await S.deletePackage(req.params.id); sendSuccess(res, null, 'Package deleted'); });

// Bookings
export const bookings = wrap(async (req, res) => sendSuccess(res, await S.getBookings(req.query)));
export const bookingStatus = wrap(async (req, res) => sendSuccess(res, await S.updateBookingStatus(req.params.id, req.body.status, req.body.refund), 'Booking updated'));

// Payments
export const payments = wrap(async (req, res) => sendSuccess(res, await S.getPayments(req.query)));
export const refund = wrap(async (req, res) => sendSuccess(res, await S.refundPayment(req.params.id, req.body), 'Payment refunded'));

// Reports
export const reports = wrap(async (req, res) => sendSuccess(res, await S.getReports(req.query)));
export const resolve = wrap(async (req, res) => sendSuccess(res, await S.resolveReport(req.params.id, req.body), 'Report updated'));

// Reviews
export const reviews = wrap(async (req, res) => sendSuccess(res, await S.getReviews(req.query)));
export const removeReview = wrap(async (req, res) => { await S.deleteReview(req.params.id); sendSuccess(res, null, 'Review deleted'); });

// Booking details
export const bookingDetails = wrap(async (req, res) => sendSuccess(res, await S.getBookingDetails(req.params.id)));

// CSV downloads
const sendCsv = (res, name, csv) => {
  const date = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}-${date}.csv"`);
  res.send(csv);
};
export const exportBookings = wrap(async (req, res) => sendCsv(res, 'bookings', await S.exportBookingsCsv(req.query)));
export const exportPayments = wrap(async (req, res) => sendCsv(res, 'payments', await S.exportPaymentsCsv(req.query)));

// Support inbox
export const support = wrap(async (req, res) => sendSuccess(res, await S.getSupportRequests(req.query)));
export const supportReply = wrap(async (req, res) => sendSuccess(res, await S.replySupport(req.params.id, req.body, req.user._id), 'Saved'));

// Platform settings
export const settings = wrap(async (req, res) => sendSuccess(res, await S.getPlatformSettings()));
export const saveSettings = wrap(async (req, res) => sendSuccess(res, await S.updatePlatformSettings(req.body), 'Settings saved'));
