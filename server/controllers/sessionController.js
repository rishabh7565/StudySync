import { randomUUID } from 'node:crypto';
import StudySession from '../models/StudySession.js';
import { assertSubjectOwnership, assertTaskOwnership } from '../utils/ownership.js';
import { startOfDay, endOfDay } from '../utils/dates.js';
import { badRequest, notFound } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listSessions = asyncHandler(async (req, res) => {
  const { subjectId, limit = '30' } = req.query;
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 30));

  const query = { userId: req.user._id };
  if (subjectId && subjectId !== 'all') query.subjectId = subjectId;

  const now = new Date();
  const [sessions, todayAgg, totalAgg] = await Promise.all([
    StudySession.find(query)
      .populate('subjectId', 'name code color')
      .populate('taskId', 'title')
      .sort({ endedAt: -1 })
      .limit(safeLimit)
      .lean(),
    StudySession.aggregate([
      {
        $match: {
          userId: req.user._id,
          endedAt: { $gte: startOfDay(now), $lte: endOfDay(now) },
        },
      },
      {
        $group: {
          _id: null,
          minutes: { $sum: '$durationMinutes' },
          count: { $sum: 1 },
        },
      },
    ]),
    StudySession.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: null,
          minutes: { $sum: '$durationMinutes' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      sessions,
      summary: {
        todayMinutes: todayAgg[0]?.minutes || 0,
        todaySessions: todayAgg[0]?.count || 0,
        totalMinutes: totalAgg[0]?.minutes || 0,
        totalSessions: totalAgg[0]?.count || 0,
      },
    },
  });
});

export const createSession = asyncHandler(async (req, res) => {
  await assertSubjectOwnership(req.user._id, req.body.subjectId);
  await assertTaskOwnership(req.user._id, req.body.taskId);

  const endedAt = req.body.endedAt || new Date();
  const startedAt =
    req.body.startedAt || new Date(endedAt.getTime() - req.body.durationMinutes * 60 * 1000);

  if (startedAt > endedAt) {
    throw badRequest('Session end must be on or after the start.');
  }

  const retryKey = { userId: req.user._id, clientSessionId: req.body.clientSessionId };
  const findPrevious = () =>
    StudySession.findOne(retryKey)
      .populate('subjectId', 'name code color')
      .populate('taskId', 'title');
  const replay = (existing) => {
    return res.status(200).json({
      success: true,
      duplicate: true,
      message: 'Session was already recorded.',
      data: { session: existing },
    });
  };
  if (req.body.clientSessionId) {
    const previous = await findPrevious();
    if (previous) return replay(previous);
  }
  let created;
  try {
    created = await StudySession.create({
      userId: req.user._id,
      subjectId: req.body.subjectId || null,
      taskId: req.body.taskId || null,
      mode: req.body.mode,
      durationMinutes: req.body.durationMinutes,
      startedAt,
      endedAt,
      notes: req.body.notes,
      clientSessionId: req.body.clientSessionId || randomUUID(),
    });
  } catch (error) {
    // A concurrent retry can win between the first lookup and the insert.
    if (error.code !== 11000 || !req.body.clientSessionId) throw error;
    const previous = await findPrevious();
    if (!previous) throw error;
    return replay(previous);
  }
  const session = await StudySession.findById(created._id)
    .populate('subjectId', 'name code color')
    .populate('taskId', 'title');

  return res.status(201).json({
    success: true,
    duplicate: false,
    message: 'Study session logged.',
    data: { session },
  });
});

export const deleteSession = asyncHandler(async (req, res) => {
  const deleted = await StudySession.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) throw notFound('Study session not found.');

  res.json({
    success: true,
    message: 'Study session deleted.',
  });
});
