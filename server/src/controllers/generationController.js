import Profile from '../models/Profile.js';
import Generation from '../models/Generation.js';
import { generateWithAI } from '../services/aiService.js';

const VALID_KINDS = new Set(['resume', 'interview']);

export async function createGeneration(req, res, next) {
  try {
    const kind = req.params.kind;
    if (!VALID_KINDS.has(kind)) {
      return res.status(400).json({ message: 'Invalid generation type' });
    }
    const profile = await Profile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(400).json({ message: 'Please save your profile before generating content' });
    }

    const overrideRole = typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim() : '';
    const effectiveRole = overrideRole || profile.targetRole;
    if (effectiveRole.length > 120) {
      return res.status(400).json({ message: 'Target role must be 120 characters or fewer' });
    }

    const { content, provider, isDemo } = await generateWithAI({
      kind,
      profile: profile.toObject(),
      targetRole: effectiveRole
    });

    const generation = await Generation.create({
      user: req.user._id,
      type: kind,
      targetRole: effectiveRole,
      mode: isDemo ? 'demo' : 'live',
      provider,
      inputSnapshot: {
        education: profile.education,
        skills: profile.skills,
        experience: profile.experience
      },
      content
    });
    res.status(201).json({ generation });
  } catch (e) { next(e); }
}

export async function getHistory(req, res, next) {
  try {
    const filter = { user: req.user._id };
    if (req.query.type && VALID_KINDS.has(req.query.type)) {
      filter.type = req.query.type;
    }
    const items = await Generation.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ generations: items });
  } catch (e) { next(e); }
}

export async function deleteGeneration(req, res, next) {
  try {
    const deleted = await Generation.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ message: 'Generation item not found' });
    }
    res.json({ message: 'Generation deleted', id: deleted._id });
  } catch (e) { next(e); }
}
