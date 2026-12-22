import Assignment from '../models/Assignment.js';
import { assertSubjectOwnership } from '../utils/ownership.js';
import { startOfDay } from '../utils/dates.js';
import { notFound } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listAssignments = asyncHandler(async (req, res) => {
  const { status, subjectId } = req.query;
  const query = { userId: req.user._id };
  const todayStart = startOfDay(new Date());

  if (status === 'overdue') {
    query.status = { $ne: 'submitted' };
    query.dueDate = { $lt: todayStart };
  } else if (status && status !== 'all') {
    query.status = status;
  }

  if (subjectId && subjectId !== 'all') query.subjectId = subjectId;

  const assignments = await Assignment.find(query)
    .populate('subjectId', 'name code color')
    .sort({ dueDate: 1 })
    .lean();

  const withFlags = assignments.map((item) => ({
    ...item,
    isOverdue: item.status !== 'submitted' && new Date(item.dueDate) < todayStart,
  }));

  res.json({
    success: true,
    data: { assignments: withFlags },
  });
});

export const createAssignment = asyncHandler(async (req, res) => {
  await assertSubjectOwnership(req.user._id, req.body.subjectId);

  const created = await Assignment.create({
    ...req.body,
    userId: req.user._id,
    submittedAt: req.body.status === 'submitted' ? new Date() : null,
  });

  const assignment = await Assignment.findById(created._id).populate(
    'subjectId',
    'name code color'
  );

  res.status(201).json({
    success: true,
    message: 'Assignment created.',
    data: { assignment },
  });
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findOne({ _id: req.params.id, userId: req.user._id });
  if (!assignment) throw notFound('Assignment not found.');

  if (req.body.subjectId !== undefined) {
    await assertSubjectOwnership(req.user._id, req.body.subjectId);
  }

  Object.assign(assignment, req.body);
  if (req.body.status === 'submitted' && !assignment.submittedAt) {
    assignment.submittedAt = new Date();
  } else if (req.body.status && req.body.status !== 'submitted') {
    assignment.submittedAt = null;
  }

  await assignment.save();
  const populated = await Assignment.findById(assignment._id).populate(
    'subjectId',
    'name code color'
  );

  res.json({
    success: true,
    message: 'Assignment updated.',
    data: { assignment: populated },
  });
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const deleted = await Assignment.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) throw notFound('Assignment not found.');

  res.json({
    success: true,
    message: 'Assignment deleted.',
  });
});
