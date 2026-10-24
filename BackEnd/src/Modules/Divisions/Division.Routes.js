import { Router } from 'express';
import { getAll, getOne, create, update } from './Division.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

const router = Router();
router.get('/', getAll);
router.get('/:id', getOne);
router.post('/', authenticate, authorizeRole('admin'), create);
router.put('/:id', authenticate, authorizeRole('admin'), update);
export default router;