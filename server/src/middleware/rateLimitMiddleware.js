import rateLimit from 'express-rate-limit';
import Generation from '../models/Generation.js';

export const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX || 30),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' && process.env.ENABLE_TEST_RATE_LIMIT !== 'true',
  message: { message: 'Too many authentication attempts. Please try again later.' }
});

export async function generationLimit(req, res, next) {
  try {
    const since = new Date(Date.now() - 60 * 60 * 1000);
    const count = await Generation.countDocuments({ user: req.user._id, createdAt: { $gte: since } });
    const limit = Number(process.env.GENERATION_LIMIT_PER_HOUR || 10);
    if (count >= limit) {
      return res.status(429).json({ message: `Hourly generation limit reached (${limit}). Try again later.` });
    }
    next();
  } catch (error) { next(error); }
}
