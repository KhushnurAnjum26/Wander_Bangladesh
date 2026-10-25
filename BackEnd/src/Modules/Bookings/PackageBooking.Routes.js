// Package bookings (traveller books an agency's tour package → pays with SSLCommerz).
// Separate from the teammate's journey-planner routes in Booking.Routes.js.
import { Router } from 'express';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';
import * as S from './Booking.Service.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const router = Router();
router.use(authenticate);

// traveller: book a package   body: { packageId, travelDate, people }
router.post('/', authorizeRole('traveller'), wrap(async (req, res) =>
  sendSuccess(res, await S.createBooking(req.body, req.user), 'Booked', 201)));

// traveller: my package bookings
router.get('/my', authorizeRole('traveller'), wrap(async (req, res) =>
  sendSuccess(res, await S.getMyBookings(req.user._id))));

// agency: bookings for my packages
router.get('/agency', authorizeRole('agency'), wrap(async (req, res) =>
  sendSuccess(res, await S.getAgencyBookings(req.user._id))));

// agency/admin: confirm, cancel or complete   body: { status }
router.patch('/:id/status', authorizeRole('agency', 'admin'), wrap(async (req, res) =>
  sendSuccess(res, await S.updateStatus(req.params.id, req.body.status, req.user), 'Updated')));

// traveller: cancel my unpaid booking
router.patch('/:id/cancel', authorizeRole('traveller'), wrap(async (req, res) =>
  sendSuccess(res, await S.cancelMine(req.params.id, req.user), 'Cancelled')));

export default router;