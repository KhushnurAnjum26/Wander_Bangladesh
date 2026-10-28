import { Router } from 'express';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';
import * as C from './Review.Controller.js';

const router = Router();

// Public
router.get('/package/:packageId', C.forPackage);

// Traveller only
router.use(authenticate, authorizeRole('traveller'));
router.get('/my', C.mine);          // before '/:id'
router.post('/', C.create);         // body: { packageId, rating, comment }
router.put('/:id', C.update);       // body: { rating?, comment? }
router.delete('/:id', C.remove);

export default router;
