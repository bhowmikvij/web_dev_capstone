import Profile from '../models/Profile.js';

export async function getProfile(req, res, next) {
  try {
    res.json({ profile: await Profile.findOne({ user: req.user._id }) });
  } catch (e) { next(e); }
}

export async function saveProfile(req, res, next) {
  try {
    const { education = '', skills = [], experience = '', targetRole } = req.body;
    const trimmedRole = typeof targetRole === 'string' ? targetRole.trim() : '';
    if (!trimmedRole) return res.status(400).json({ message: 'Target role is required' });
    if (trimmedRole.length > 120) return res.status(400).json({ message: 'Target role must be 120 characters or fewer' });

    const trimmedEducation = typeof education === 'string' ? education.trim() : '';
    const trimmedExperience = typeof experience === 'string' ? experience.trim() : '';
    if (trimmedEducation.length > 2000) return res.status(400).json({ message: 'Education must be 2000 characters or fewer' });
    if (trimmedExperience.length > 5000) return res.status(400).json({ message: 'Experience must be 5000 characters or fewer' });

    const rawSkills = Array.isArray(skills) ? skills : String(skills).split(',');
    const seen = new Set();
    const normalizedSkills = [];
    for (const item of rawSkills) {
      const cleaned = String(item).trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        normalizedSkills.push(cleaned);
      }
    }
    if (normalizedSkills.length > 40) {
      return res.status(400).json({ message: 'You can save up to 40 skills' });
    }

    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      {
        education: trimmedEducation,
        skills: normalizedSkills,
        experience: trimmedExperience,
        targetRole: trimmedRole
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json({ profile });
  } catch (e) { next(e); }
}
