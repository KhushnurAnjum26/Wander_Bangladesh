import { Router } from 'express';
import * as C from './Package.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

const router = Router();

router.get('/', C.getAll);
router.get('/mine', authenticate, authorizeRole('agency'), C.getMine); // must be before /:id
router.get('/:id', C.getOne);
router.post('/', authenticate, authorizeRole('agency'), C.create);
router.put('/:id', authenticate, authorizeRole('agency', 'admin'), C.update);
router.delete('/:id', authenticate, authorizeRole('agency', 'admin'), C.remove);

export default router;