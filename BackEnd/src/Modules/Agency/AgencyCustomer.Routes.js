import { Router } from 'express';
import * as Customer from './AgencyCustomer.Controller.js';

// Mounted at /api/agency/customers (see Agency.Routes.js)
const router = Router();

router.get('/', Customer.list);                  // ?search=camille&page=1&limit=10
router.get('/:id', Customer.getOne);
router.get('/:id/bookings', Customer.bookings);

export default router;
