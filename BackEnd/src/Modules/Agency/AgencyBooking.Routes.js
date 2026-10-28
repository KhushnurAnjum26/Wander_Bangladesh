import { Router } from 'express';
import * as Booking from './AgencyBooking.Controller.js';

// Mounted at /api/agency/bookings (see Agency.Routes.js)
const router = Router();

router.get('/', Booking.list);                   // ?status=pending&paymentStatus=paid&search=tea&page=1&limit=10
router.get('/:id', Booking.getOne);
router.patch('/:id/status', Booking.setStatus);  // body: { status: 'confirmed' | 'completed' }
router.patch('/:id/cancel', Booking.cancel);

export default router;
