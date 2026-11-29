import { Router } from 'express';
import { register, login, refresh, logout, me } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimit } from '../middleware/rateLimitMiddleware.js';

const router = Router();
router.post('/register', authLimit, register);
router.post('/login', authLimit, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', protect, me);

export default router;
