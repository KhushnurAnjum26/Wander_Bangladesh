import { Router } from 'express';
import * as Experience from './AgencyExperience.Controller.js';

// Mounted at /api/agency/experiences (see Agency.Routes.js)
const router = Router();

router.get('/', Experience.list);                     // ?status=draft&search=kaptai&page=1&limit=10
router.get('/:id', Experience.getOne);
router.post('/', Experience.create);                  // { title, division, price, durationDays, maxPeople, ... }
router.put('/:id', Experience.update);
router.patch('/:id/status', Experience.setStatus);    // { status: 'draft' | 'published' | 'paused' }
router.delete('/:id', Experience.remove);             // 409 if it still has pending/confirmed bookings

export default router;
