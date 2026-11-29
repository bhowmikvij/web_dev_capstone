import { Router } from 'express';
import { getProfile, saveProfile } from '../controllers/profileController.js';
import { protect } from '../middleware/authMiddleware.js';
const router = Router();
router.use(protect);
router.get('/', getProfile);
router.put('/', saveProfile);
export default router;
