import Generation from '../models/Generation.js';
import User from '../models/User.js';
import Profile from '../models/Profile.js';

export async function usageReport(_req, res, next) {
  try {
    const [summary] = await Generation.aggregate([
      {
        $group: {
          _id: null,
          totalGenerations: { $sum: 1 },
          resumeCount: { $sum: { $cond: [{ $eq: ['$type', 'resume'] }, 1, 0] } },
          interviewCount: { $sum: { $cond: [{ $eq: ['$type', 'interview'] }, 1, 0] } },
          liveCount: { $sum: { $cond: [{ $eq: ['$mode', 'live'] }, 1, 0] } },
          demoCount: { $sum: { $cond: [{ $ne: ['$mode', 'live'] }, 1, 0] } }
        }
      },
      { $project: { _id: 0, totalGenerations: 1, resumeCount: 1, interviewCount: 1, liveCount: 1, demoCount: 1 } }
    ]);

    const [totalUsers, totalProfiles, byUser] = await Promise.all([
      User.countDocuments(),
      Profile.countDocuments(),
      Generation.aggregate([
        {
          $group: {
            _id: '$user',
            total: { $sum: 1 },
            resumeCount: { $sum: { $cond: [{ $eq: ['$type', 'resume'] }, 1, 0] } },
            interviewCount: { $sum: { $cond: [{ $eq: ['$type', 'interview'] }, 1, 0] } },
            latest: { $max: '$createdAt' }
          }
        },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        {
          $project: {
            _id: 0,
            name: '$user.name',
            email: '$user.email',
            total: 1,
            resumeCount: 1,
            interviewCount: 1,
            latest: 1
          }
        },
        { $sort: { total: -1 } },
        { $limit: 20 }
      ])
    ]);

    res.json({
      summary: {
        totalGenerations: summary?.totalGenerations || 0,
        resumeCount: summary?.resumeCount || 0,
        interviewCount: summary?.interviewCount || 0,
        liveCount: summary?.liveCount || 0,
        demoCount: summary?.demoCount || 0,
        totalUsers,
        totalProfiles
      },
      byUser
    });
  } catch (e) { next(e); }
}
