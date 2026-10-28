import { Router } from 'express';
import * as C from './AgencyNotification.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

// Mounted at /api/agency/notifications (see Agency.Routes.js)
const router = Router();
router.use(authenticate, authorizeRole('agency'));

router.get('/', C.list);                    // ?unread=true&page=1&limit=10
router.get('/unread-count', C.unreadCount); // must be before /:id
router.patch('/read-all', C.readAll);       // must be before /:id
router.patch('/:id/read', C.read);
router.delete('/:id', C.remove);

export default router;
