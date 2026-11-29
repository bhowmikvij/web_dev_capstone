import { Router } from 'express';
import { usageReport } from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
const router = Router();
router.get('/usage', protect, authorize('admin'), usageReport);
export default router;
