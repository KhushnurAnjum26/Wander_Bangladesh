import { Router } from 'express';
import * as Overview from './AgencyOverview.Controller.js';

// Mounted at /api/agency/overview (see Agency.Routes.js). Login + agency + approved checks happen there.
const router = Router();

router.get('/summary', Overview.summary);
router.get('/revenue-stats', Overview.revenueStats);
router.get('/booking-stats', Overview.bookingStats);     // ?year=2026
router.get('/recent-activity', Overview.recentActivity); // ?limit=5

export default router;
