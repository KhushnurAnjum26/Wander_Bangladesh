import { Router } from 'express';
import * as Payment from './AgencyPayment.Controller.js';

// Mounted at /api/agency/payments (see Agency.Routes.js). Read-only for agencies.
const router = Router();

router.get('/', Payment.list);                   // ?status=success
router.get('/summary', Payment.summary);         // must stay above /:id
router.get('/:id', Payment.getOne);
router.get('/:id/status', Payment.status);

export default router;
