import { Router } from 'express';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';
import requireApproved from '../../Middlewares/RequireApproved.js';
import * as Booking from './AgencyBooking.Controller.js';

const router = Router();

// every route below = logged-in AND approved agency only
router.use(authenticate, authorizeRole('agency'), requireApproved);

// Bookings
router.get('/bookings', Booking.list);                  // ?status=pending&paymentStatus=paid&search=tea&page=1&limit=10
router.get('/bookings/:id', Booking.getOne);
router.patch('/bookings/:id/status', Booking.setStatus); // body: { status: 'confirmed' | 'completed' }
router.patch('/bookings/:id/cancel', Booking.cancel);

// Next batches add: overview, customers, payments, analytics, notifications, search

export default router;
