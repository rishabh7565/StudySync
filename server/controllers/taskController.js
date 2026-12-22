import Task from '../models/Task.js';
import { assertSubjectOwnership, assertTopicOwnership } from '../utils/ownership.js';
import { startOfDay } from '../utils/dates.js';
import { notFound } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listTasks = asyncHandler(async (req, res) => {
  const { filter: viewFilter, type, priority, subjectId, search, sort } = req.query;
  const query = { userId: req.user._id };
  const todayStart = startOfDay(new Date());

  if (type && type !== 'all') query.type = type;
  if (priority && priority !== 'all') query.priority = priority;
  if (subjectId && subjectId !== 'all') query.subjectId = subjectId;

  switch (viewFilter) {
    case 'high-priority':
      query.priority = { $in: ['high', 'critical'] };
      query.status = { $ne: 'completed' };
      break;
    case 'overdue':
      query.status = { $ne: 'completed' };
      query.dueDate = { $lt: todayStart };
      break;
    case 'upcoming':
      query.status = { $ne: 'completed' };
      query.dueDate = { $gte: todayStart };
      break;
    case 'completed':
      query.status = 'completed';
      break;
    case 'active':
      query.status = { $ne: 'completed' };
      break;
    default:
      break;
  }

  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

  let sortObj = { dueDate: 1, createdAt: -1 };
  if (sort === 'priority') sortObj = { status: 1, dueDate: 1 };
  if (sort === 'newest') sortObj = { createdAt: -1 };
  if (sort === 'duration') sortObj = { estimatedMinutes: -1 };

  const tasks = await Task.find(query)
    .populate('subjectId', 'name code color difficulty')
    .populate('topicId', 'title moduleName completed')
    .sort(sortObj)
    .lean();

  if (sort === 'priority') {
    const rank = { critical: 4, high: 3, medium: 2, low: 1 };
    tasks.sort((a, b) => (rank[b.priority] || 0) - (rank[a.priority] || 0));
  }

  // Summary counts computed from all user tasks
  const allTasks = await Task.find({ userId: req.user._id }).select('status priority dueDate estimatedMinutes').lean();
  const summary = {
    total: allTasks.length,
    pending: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    highPriority: 0,
    remainingMinutes: 0,
  };

  for (const t of allTasks) {
    if (t.status === 'completed') {
      summary.completed += 1;
    } else {
      summary.remainingMinutes += t.estimatedMinutes || 0;
      if (t.status === 'in-progress') summary.inProgress += 1;
      else summary.pending += 1;
      if (new Date(t.dueDate) < todayStart) summary.overdue += 1;
      if (t.priority === 'high' || t.priority === 'critical') summary.highPriority += 1;
    }
  }

  res.json({
    success: true,
    data: { tasks, summary },
  });
});

export const createTask = asyncHandler(async (req, res) => {
  await assertSubjectOwnership(req.user._id, req.body.subjectId);
  await assertTopicOwnership(req.user._id, req.body.topicId, req.body.subjectId);

  const payload = {
    ...req.body,
    userId: req.user._id,
    completedAt: req.body.status === 'completed' ? new Date() : null,
  };

  const created = await Task.create(payload);
  const task = await Task.findById(created._id)
    .populate('subjectId', 'name code color difficulty')
    .populate('topicId', 'title moduleName completed');

  res.status(201).json({
    success: true,
    message: 'Backlog item added.',
    data: { task },
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const existing = await Task.findOne({ _id: req.params.id, userId: req.user._id });
  if (!existing) throw notFound('Task not found.');

  const nextSubjectId =
    req.body.subjectId !== undefined ? req.body.subjectId : existing.subjectId;
  if (req.body.subjectId !== undefined) {
    await assertSubjectOwnership(req.user._id, req.body.subjectId);
  }
  if (req.body.topicId !== undefined) {
    await assertTopicOwnership(req.user._id, req.body.topicId, nextSubjectId);
  }

  Object.assign(existing, req.body);

  if (req.body.status === 'completed' && !existing.completedAt) {
    existing.completedAt = new Date();
  } else if (req.body.status && req.body.status !== 'completed') {
    existing.completedAt = null;
  }

  await existing.save();

  const task = await Task.findById(existing._id)
    .populate('subjectId', 'name code color difficulty')
    .populate('topicId', 'title moduleName completed');

  res.json({
    success: true,
    message: 'Backlog item updated.',
    data: { task },
  });
});

export const markTaskMissed = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
  if (!task) throw notFound('Task not found.');

  task.missedCount = Math.min(20, (task.missedCount || 0) + 1);
  if (task.status === 'completed') {
    task.status = 'pending';
    task.completedAt = null;
  }
  await task.save();

  res.json({
    success: true,
    message: 'Task marked as missed and priority boost recorded.',
    data: { task },
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!task) throw notFound('Task not found.');

  res.json({
    success: true,
    message: 'Backlog item deleted.',
  });
});
