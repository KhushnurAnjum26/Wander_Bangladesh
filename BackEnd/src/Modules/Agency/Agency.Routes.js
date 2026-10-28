import { Router } from 'express';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';
import requireApproved from '../../Middlewares/RequireApproved.js';
import overviewRoutes from './AgencyOverview.Routes.js';
import bookingRoutes from './AgencyBooking.Routes.js';
import experienceRoutes from './AgencyExperience.Routes.js';
import customerRoutes from './AgencyCustomer.Routes.js';
import paymentRoutes from './AgencyPayment.Routes.js';
import searchRoutes from './AgencySearch.Routes.js';
import analyticsRoutes from './AgencyAnalytics.Routes.js';
import notificationRoutes from './AgencyNotification.Routes.js';
import payoutRoutes from './AgencyPayout.Routes.js';
import payoutAccountRoutes from './AgencyPayoutAccount.Routes.js';
import supportRoutes from './AgencySupport.Routes.js';
import messageRoutes from './AgencyMessage.Routes.js';

const router = Router();

// every route below = logged-in AND approved agency only
router.use(authenticate, authorizeRole('agency'), requireApproved);

router.use('/overview', overviewRoutes);             // /summary, /revenue-stats, /booking-stats, /recent-activity
router.use('/bookings', bookingRoutes);              // /, /:id, /:id/status, /:id/cancel
router.use('/experiences', experienceRoutes);        // /, /:id, /:id/status
router.use('/customers', customerRoutes);            // /, /:id, /:id/bookings
router.use('/payments', paymentRoutes);              // /, /summary, /:id, /:id/status
router.use('/payouts', payoutRoutes);                // /summary, /  (cash out)
router.use('/payout-accounts', payoutAccountRoutes); // /, /:id/default, /:id
router.use('/support', supportRoutes);               // /
router.use('/search', searchRoutes);                 // /?q=
router.use('/analytics', analyticsRoutes);           // /revenue, /booking-trends, /customers
router.use('/notifications', notificationRoutes);    // /, /unread-count, /read-all, /:id/read, /:id
router.use('/messages', messageRoutes);              // /conversations, /conversations/:id, /send

export default router;
