import { Router } from 'express';
import * as C from './Admin.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';
import authorizeRole from '../../Middlewares/AuthorizeRole.js';
import { uploadImage } from './Admin.Upload.js';
import { importRestaurantsHandler } from './Admin.Import.js';

const router = Router();
router.use(authenticate, authorizeRole('admin')); // every route below = admin only

// Dashboard
router.get('/stats', C.stats);

// Users
router.get('/users', C.users);                    // ?role=agency&search=rahim&page=1&limit=10&blocked=true
router.post('/users', C.createUser);                // body: { name, email, password, role } — creates admins too
router.get('/users/:id', C.user);
router.patch('/users/:id/role', C.changeRole);    // body: { role }
router.patch('/users/:id/block', C.block);
router.patch('/users/:id/unblock', C.unblock);
router.delete('/users/:id', C.removeUser);

// Agencies
router.get('/agencies', C.agencies);              // ?status=pending
router.patch('/agencies/:id/approve', C.approve);
router.patch('/agencies/:id/reject', C.reject);   // body: { reason }
router.get('/earnings', C.earnings);              // per-agency gross / commission / payout

// Packages
router.get('/packages', C.packages);              // ?division=sylhet&active=true&search=tea
router.patch('/packages/:id/toggle', C.togglePkg);
router.delete('/packages/:id', C.removePkg);

// Bookings
router.get('/bookings', C.bookings);              // ?status=pending&paymentStatus=paid
router.patch('/bookings/:id/status', C.bookingStatus); // body: { status, refund?: 'gateway'|'manual' }
router.get('/bookings/:id', C.bookingDetails);          // booking + traveller + package + agency + payments

// Payments
router.get('/payments', C.payments);              // ?status=success
router.post('/payments/:id/refund', C.refund);    // body: { note, manual: true|false }

// CSV downloads (same filters as the lists)
router.get('/export/bookings', C.exportBookings);   // ?status=&paymentStatus=
router.get('/export/payments', C.exportPayments);   // ?status=

// Reports
router.get('/reports', C.reports);                // ?status=open
router.patch('/reports/:id', C.resolve);          // body: { status, adminNote }

// Reviews
router.get('/reviews', C.reviews);                // ?maxRating=2
router.delete('/reviews/:id', C.removeReview);

// Support inbox
router.get('/support', C.support);                // ?status=Open
router.patch('/support/:id', C.supportReply);     // body: { reply, status }

// Platform settings
router.get('/settings', C.settings);
router.put('/settings', C.saveSettings);          // body: { commissionRate: 0.1 }

// Image upload (form-data, field "image") -> { url }
router.post('/upload', uploadImage);

// Bulk import restaurants from CSV (form-data: file, dryRun=true|false)
router.post('/import/restaurants', importRestaurantsHandler);

export default router;
