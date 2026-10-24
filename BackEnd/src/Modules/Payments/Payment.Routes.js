import { Router } from 'express';
import * as C from './Payment.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

const router = Router();

router.post('/init/:bookingId', authenticate, authorizeRole('traveller'), C.init);
router.get('/my', authenticate, C.mine);

// Called by SSLCommerz — no login token here
router.post('/success', C.success);
router.post('/fail', C.fail);
router.post('/cancel', C.cancel);
router.post('/ipn', C.ipn);

export default router;
