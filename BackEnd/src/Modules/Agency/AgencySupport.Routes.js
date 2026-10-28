import { Router } from 'express';
import * as Support from './AgencySupport.Controller.js';

// Mounted at /api/agency/support (see Agency.Routes.js)
const router = Router();

router.get('/', Support.list);      // the agency's own requests
router.post('/', Support.create);   // { type, reference?, priority?, description }

export default router;
