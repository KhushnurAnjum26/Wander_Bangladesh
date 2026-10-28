import { Router } from 'express';
import * as C from './Contact.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

const router = Router();
const admin = [authenticate, authorizeRole('admin')];

// Public
router.get('/info', C.info);
router.post('/', C.create);

// Admin only
router.put('/info', ...admin, C.saveInfo);
router.get('/messages', ...admin, C.list);
router.patch('/messages/:id', ...admin, C.update);
router.delete('/messages/:id', ...admin, C.remove);

export default router;