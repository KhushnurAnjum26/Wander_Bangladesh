import { Router } from 'express';
import * as Search from './AgencySearch.Controller.js';

// Mounted at /api/agency/search (see Agency.Routes.js)
const router = Router();

router.get('/', Search.search);                  // ?q=tea&type=trips|guests|bookings

export default router;
