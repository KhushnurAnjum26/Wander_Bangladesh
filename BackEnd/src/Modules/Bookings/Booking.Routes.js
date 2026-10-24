import { Router } from 'express';
import * as C from './Booking.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

const router = Router();
router.use(authenticate);

router.post('/', authorizeRole('traveller'), C.create);
router.get('/my', authorizeRole('traveller'), C.mine);
router.get('/agency', authorizeRole('agency'), C.agency);
router.patch('/:id/status', authorizeRole('agency', 'admin'), C.status);
router.patch('/:id/cancel', authorizeRole('traveller'), C.cancel);

export default router;