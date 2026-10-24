import { Router } from 'express';
import { register, login, me, changePassword, updateProfile } from './Auth.Controller.js';
import authenticate from '../../Middlewares/Authenticate.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, me);
router.patch('/password', authenticate, changePassword); // body: { currentPassword, newPassword }
router.patch('/profile', authenticate, updateProfile);   // body: { name }

export default router;
