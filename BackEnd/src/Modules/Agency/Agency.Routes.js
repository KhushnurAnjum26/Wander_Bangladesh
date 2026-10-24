import { Router } from 'express';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';
import requireApproved from '../../Middlewares/RequireApproved.js';
import * as Overview from './AgencyOverview.Controller.js';
import * as Booking from './AgencyBooking.Controller.js';
import * as Customer from './AgencyCustomer.Controller.js';
import * as Payment from './AgencyPayment.Controller.js';
import * as Search from './AgencySearch.Controller.js';
import analyticsRoutes from './AgencyAnalytics.Routes.js';
import notificationRoutes from './AgencyNotification.Routes.js';
import messageRoutes from './AgencyMessage.Routes.js';

const router = Router();

// every route below = logged-in AND approved agency only
router.use(authenticate, authorizeRole('agency'), requireApproved);

// Overview
router.get('/overview/summary', Overview.summary);
router.get('/overview/revenue-stats', Overview.revenueStats);
router.get('/overview/booking-stats', Overview.bookingStats);     // ?year=2026
router.get('/overview/recent-activity', Overview.recentActivity); // ?limit=5

// Bookings
router.get('/bookings', Booking.list);                  // ?status=pending&paymentStatus=paid&search=tea&page=1&limit=10
router.get('/bookings/:id', Booking.getOne);
router.patch('/bookings/:id/status', Booking.setStatus); // body: { status: 'confirmed' | 'completed' }
router.patch('/bookings/:id/cancel', Booking.cancel);

// Customers
router.get('/customers', Customer.list);                 // ?search=camille&page=1&limit=10
router.get('/customers/:id', Customer.getOne);
router.get('/customers/:id/bookings', Customer.bookings);

// Payments (read-only for agencies). /summary must stay above /:id
router.get('/payments', Payment.list);                   // ?status=success
router.get('/payments/summary', Payment.summary);
router.get('/payments/:id', Payment.getOne);
router.get('/payments/:id/status', Payment.status);

// Search
router.get('/search', Search.search);                    // ?q=tea&type=trips|guests|bookings

// Analytics, Notifications, Messages (each has its own routes file)
router.use('/analytics', analyticsRoutes);               // /revenue, /booking-trends, /customers
router.use('/notifications', notificationRoutes);        // /, /unread-count, /read-all, /:id/read, /:id
router.use('/messages', messageRoutes);                  // /conversations, /conversations/:id, /send

export default router;