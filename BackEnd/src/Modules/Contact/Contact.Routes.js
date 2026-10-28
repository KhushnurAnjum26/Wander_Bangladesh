import { Router } from 'express';
import * as C from './Contact.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

const router = Router();
const admin = [authenticate, authorizeRole('admin')];

// Public
router.get('/info', C.info);                       // contact details shown on the site
router.post('/', C.create);                        // body: { name, email, subject, message }

// Admin only
router.put('/info', ...admin, C.saveInfo);         // body: { email, phone, whatsapp, address, hours }
router.get('/messages', ...admin, C.list);         // ?status=new&search=...&page=1
router.patch('/messages/:id', ...admin, C.update); // body: { status, adminNote }
router.delete('/messages/:id', ...admin, C.remove);

export default router;
