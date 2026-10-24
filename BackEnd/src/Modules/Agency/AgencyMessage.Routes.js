import { Router } from 'express';
import * as C from './AgencyMessage.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

// Mounted at /api/agency/messages (see Agency.Routes.js)
const router = Router();
router.use(authenticate, authorizeRole('agency'));

router.get('/conversations', C.conversations);
router.get('/conversations/:id', C.messages);              // ?page=1&limit=30
router.patch('/conversations/:id/read', C.markRead);
router.post('/send', C.send);                              // { text, conversationId } or { text, recipientId }

export default router;
