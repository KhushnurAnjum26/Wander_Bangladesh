import { Router } from 'express';
import * as C from './AgencyAnalytics.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

// Mounted at /api/agency/analytics (see Agency.Routes.js)
const router = Router();
router.use(authenticate, authorizeRole('agency'));

router.get('/revenue', C.revenue);                 // ?months=12
router.get('/booking-trends', C.bookingTrends);    // ?months=6
router.get('/customers', C.customers);

export default router;
