import { Router } from 'express';
import * as Payout from './AgencyPayout.Controller.js';

// Mounted at /api/agency/payouts (see Agency.Routes.js)
const router = Router();

router.get('/summary', Payout.summary);   // must stay above any /:id route. { available, pending, paidOut, fee, minAmount }
router.get('/', Payout.list);             // cash-out history ?page=1&limit=10
router.post('/', Payout.request);         // { amount, methodId }

export default router;
