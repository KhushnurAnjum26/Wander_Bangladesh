import { Router } from 'express';
import * as C from './Payment.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';
import { validate } from '../../Middlewares/ValidateRequest.js';
import { addMethodSchema } from '../../Validators/Payment.Validator.js';

const router = Router();

router.post('/init/:bookingId', authenticate, authorizeRole('traveller'), C.init);
router.get('/my', authenticate, C.mine);

// Traveller wallet
router.get('/wallet', authenticate, authorizeRole('traveller'), C.wallet);
router.get('/transactions', authenticate, authorizeRole('traveller'), C.listTransactions);
router.get('/transactions/:id', authenticate, authorizeRole('traveller'), C.getTransaction);
router.get('/transactions/:id/receipt', authenticate, authorizeRole('traveller'), C.receipt);
router.get('/methods', authenticate, authorizeRole('traveller'), C.listMethods);
router.post('/methods', authenticate, authorizeRole('traveller'), validate(addMethodSchema), C.addMethod);
router.post('/methods/:id/default', authenticate, authorizeRole('traveller'), C.setDefaultMethod);
router.delete('/methods/:id', authenticate, authorizeRole('traveller'), C.removeMethod);

// Called by SSLCommerz — no login token here
router.post('/success', C.success);
router.post('/fail', C.fail);
router.post('/cancel', C.cancel);
router.post('/ipn', C.ipn);

export default router;
