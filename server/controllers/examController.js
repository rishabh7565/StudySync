import Exam from '../models/Exam.js';
import { assertSubjectOwnership } from '../utils/ownership.js';
import { diffDays, toDateKey } from '../utils/dates.js';
import { notFound } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listExams = asyncHandler(async (req, res) => {
  const { subjectId, upcomingOnly } = req.query;
  const query = { userId: req.user._id };

  if (subjectId && subjectId !== 'all') query.subjectId = subjectId;

  const exams = await Exam.find(query)
    .populate('subjectId', 'name code color difficulty')
    .sort({ examDate: 1 })
    .lean();

  const todayKey = toDateKey(new Date());
  const enriched = exams
    .map((exam) => ({
      ...exam,
      daysRemaining: diffDays(todayKey, exam.examDate),
    }))
    .filter((exam) => (upcomingOnly === 'true' ? exam.daysRemaining >= 0 : true));

  res.json({
    success: true,
    data: { exams: enriched },
  });
});

export const createExam = asyncHandler(async (req, res) => {
  await assertSubjectOwnership(req.user._id, req.body.subjectId);

  const created = await Exam.create({
    ...req.body,
    userId: req.user._id,
  });

  const exam = await Exam.findById(created._id).populate('subjectId', 'name code color difficulty');

  res.status(201).json({
    success: true,
    message: 'Exam scheduled.',
    data: {
      exam: {
        ...exam.toJSON(),
        daysRemaining: diffDays(toDateKey(new Date()), exam.examDate),
      },
    },
  });
});

export const updateExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findOne({ _id: req.params.id, userId: req.user._id });
  if (!exam) throw notFound('Exam not found.');

  if (req.body.subjectId !== undefined) {
    await assertSubjectOwnership(req.user._id, req.body.subjectId);
  }

  Object.assign(exam, req.body);
  await exam.save();

  const populated = await Exam.findById(exam._id).populate(
    'subjectId',
    'name code color difficulty'
  );

  res.json({
    success: true,
    message: 'Exam updated.',
    data: {
      exam: {
        ...populated.toJSON(),
        daysRemaining: diffDays(toDateKey(new Date()), populated.examDate),
      },
    },
  });
});

export const deleteExam = asyncHandler(async (req, res) => {
  const deleted = await Exam.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) throw notFound('Exam not found.');

  res.json({
    success: true,
    message: 'Exam deleted.',
  });
});
