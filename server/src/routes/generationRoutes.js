import { Router } from 'express';
import { createGeneration, getHistory, deleteGeneration } from '../controllers/generationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { generationLimit } from '../middleware/rateLimitMiddleware.js';

const router = Router();
router.use(protect);
router.get('/', getHistory);
router.post('/resume', generationLimit, (req, res, next) => { req.params.kind = 'resume'; createGeneration(req, res, next); });
router.post('/interview', generationLimit, (req, res, next) => { req.params.kind = 'interview'; createGeneration(req, res, next); });
router.delete('/:id', deleteGeneration);

export default router;
