import { Router } from 'express';
import * as C from './Report.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';

const router = Router();
router.use(authenticate); // any logged-in user can report

router.post('/', C.create); // body: { targetType: 'package'|'agency'|'review'|'user', targetId, reason }
router.get('/my', C.mine);

export default router;
