import { Router } from 'express';
import * as C from './AgencyMessage.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

// Mounted at /api/agency/messages (see Agency.Routes.js)
const router = Router();
router.use(authenticate, authorizeRole('agency'));

router.get('/', C.conversations);                          // all conversations
router.get('/:conversationId', C.messages);                // ?page=1&limit=30
router.post('/', C.send);                                  // { text, conversationId } or { text, recipientId }
router.patch('/:conversationId/read', C.markRead);

export default router;
