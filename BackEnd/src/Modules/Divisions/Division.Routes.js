import { Router } from 'express';
import * as c from './Division.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';

const router = Router();
const admin = [authenticate, authorizeRole('admin')];

// Public
router.get('/', c.getAll);
router.get('/:id', c.getOne);

// Admin: whole division
router.post('/', ...admin, c.create);
router.get('/:id/full', ...admin, c.getOneAdmin); // includes unpublished divisions
router.put('/:id', ...admin, c.update);
router.delete('/:id', ...admin, c.remove);

// Admin: items inside a section
// section = touristSpots | popularAreas | routes | restaurants | activities | facilities
router.post('/:id/:section', ...admin, c.addItem);
router.put('/:id/:section/:itemId', ...admin, c.updateItem);
router.delete('/:id/:section/:itemId', ...admin, c.removeItem);

export default router;