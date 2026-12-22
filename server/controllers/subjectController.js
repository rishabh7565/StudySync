import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import Assignment from '../models/Assignment.js';
import Exam from '../models/Exam.js';
import Note from '../models/Note.js';
import StudySession from '../models/StudySession.js';
import { conflict, notFound } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listSubjects = asyncHandler(async (req, res) => {
  const { search, difficulty } = req.query;
  const filter = { userId: req.user._id };

  if (difficulty && ['1', '2', '3', '4', '5'].includes(String(difficulty))) {
    filter.difficulty = Number(difficulty);
  }
  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { code: regex }, { description: regex }];
  }

  const subjects = await Subject.find(filter).sort({ createdAt: -1 }).lean();

  // Aggregate topic progress & study minutes per subject using real DB data
  const [topicAgg, sessionAgg, pendingTaskAgg] = await Promise.all([
    Topic.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: '$subjectId',
          totalTopics: { $sum: 1 },
          completedTopics: { $sum: { $cond: ['$completed', 1, 0] } },
        },
      },
    ]),
    StudySession.aggregate([
      { $match: { userId: req.user._id, subjectId: { $ne: null } } },
      {
        $group: {
          _id: '$subjectId',
          totalStudyMinutes: { $sum: '$durationMinutes' },
        },
      },
    ]),
    Task.aggregate([
      { $match: { userId: req.user._id, subjectId: { $ne: null }, status: { $ne: 'completed' } } },
      { $group: { _id: '$subjectId', pendingTasks: { $sum: 1 } } },
    ]),
  ]);

  const topicMap = new Map(topicAgg.map((row) => [String(row._id), row]));
  const sessionMap = new Map(sessionAgg.map((row) => [String(row._id), row.totalStudyMinutes]));
  const taskMap = new Map(pendingTaskAgg.map((row) => [String(row._id), row.pendingTasks]));

  const enriched = subjects.map((subject) => {
    const key = String(subject._id);
    const tStats = topicMap.get(key) || { totalTopics: 0, completedTopics: 0 };
    const completionPercentage =
      tStats.totalTopics > 0
        ? Math.round((tStats.completedTopics / tStats.totalTopics) * 100)
        : 0;

    return {
      ...subject,
      totalTopics: tStats.totalTopics,
      completedTopics: tStats.completedTopics,
      pendingTopics: tStats.totalTopics - tStats.completedTopics,
      completionPercentage,
      totalStudyMinutes: sessionMap.get(key) || 0,
      pendingTasks: taskMap.get(key) || 0,
    };
  });

  res.json({
    success: true,
    data: { subjects: enriched },
  });
});

export const getSubjectById = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, userId: req.user._id }).lean();
  if (!subject) throw notFound('Subject not found.');

  const [topics, tasks, exams, assignments, studyAgg] = await Promise.all([
    Topic.find({ userId: req.user._id, subjectId: subject._id }).sort({ moduleName: 1, order: 1, createdAt: 1 }).lean(),
    Task.find({ userId: req.user._id, subjectId: subject._id }).sort({ dueDate: 1 }).lean(),
    Exam.find({ userId: req.user._id, subjectId: subject._id }).sort({ examDate: 1 }).lean(),
    Assignment.find({ userId: req.user._id, subjectId: subject._id }).sort({ dueDate: 1 }).lean(),
    StudySession.aggregate([
      { $match: { userId: req.user._id, subjectId: subject._id } },
      { $group: { _id: null, totalMinutes: { $sum: '$durationMinutes' } } },
    ]),
  ]);

  const totalTopics = topics.length;
  const completedTopics = topics.filter((t) => t.completed).length;
  const completionPercentage =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  res.json({
    success: true,
    data: {
      subject: {
        ...subject,
        totalTopics,
        completedTopics,
        pendingTopics: totalTopics - completedTopics,
        completionPercentage,
        totalStudyMinutes: studyAgg[0]?.totalMinutes || 0,
      },
      topics,
      tasks,
      exams,
      assignments,
    },
  });
});

export const createSubject = asyncHandler(async (req, res) => {
  const existing = await Subject.findOne({
    userId: req.user._id,
    code: req.body.code.toUpperCase(),
  });
  if (existing) {
    throw conflict(`Subject code "${req.body.code.toUpperCase()}" already exists.`);
  }

  const subject = await Subject.create({
    ...req.body,
    userId: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Subject added successfully.',
    data: {
      subject: {
        ...subject.toJSON(),
        totalTopics: 0,
        completedTopics: 0,
        pendingTopics: 0,
        completionPercentage: 0,
        totalStudyMinutes: 0,
        pendingTasks: 0,
      },
    },
  });
});

export const updateSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, userId: req.user._id });
  if (!subject) throw notFound('Subject not found.');

  if (req.body.code && req.body.code.toUpperCase() !== subject.code) {
    const dup = await Subject.findOne({
      userId: req.user._id,
      code: req.body.code.toUpperCase(),
      _id: { $ne: subject._id },
    });
    if (dup) {
      throw conflict(`Subject code "${req.body.code.toUpperCase()}" already exists.`);
    }
  }

  Object.assign(subject, req.body);
  await subject.save();

  res.json({
    success: true,
    message: 'Subject updated successfully.',
    data: { subject: subject.toJSON() },
  });
});

export const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, userId: req.user._id });
  if (!subject) throw notFound('Subject not found.');

  // Delete child topics belonging to this subject; detach optional references on tasks/notes/etc.
  await Promise.all([
    Topic.deleteMany({ userId: req.user._id, subjectId: subject._id }),
    Task.updateMany({ userId: req.user._id, subjectId: subject._id }, { $set: { subjectId: null, topicId: null } }),
    Assignment.updateMany({ userId: req.user._id, subjectId: subject._id }, { $set: { subjectId: null } }),
    Exam.updateMany({ userId: req.user._id, subjectId: subject._id }, { $set: { subjectId: null } }),
    Note.updateMany({ userId: req.user._id, subjectId: subject._id }, { $set: { subjectId: null } }),
    StudySession.updateMany({ userId: req.user._id, subjectId: subject._id }, { $set: { subjectId: null } }),
  ]);

  await subject.deleteOne();

  res.json({
    success: true,
    message: 'Subject and its syllabus topics deleted.',
  });
});

export const addModule = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, userId: req.user._id });
  if (!subject) throw notFound('Subject not found.');

  const duplicate = subject.modules.some(
    (m) => m.name.toLowerCase() === req.body.name.toLowerCase()
  );
  if (duplicate) {
    throw conflict('A module with this name already exists in this subject.');
  }

  subject.modules.push({ name: req.body.name, order: subject.modules.length });
  await subject.save();

  res.status(201).json({
    success: true,
    message: 'Module added.',
    data: { subject: subject.toJSON() },
  });
});

export const deleteModule = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, userId: req.user._id });
  if (!subject) throw notFound('Subject not found.');

  const target = subject.modules.id(req.params.moduleId);
  if (!target) throw notFound('Module not found.');

  const moduleName = target.name;
  target.deleteOne();
  await subject.save();

  // Move topics under that module to "General" so syllabus work is never silently lost
  await Topic.updateMany(
    { userId: req.user._id, subjectId: subject._id, moduleName },
    { $set: { moduleName: 'General' } }
  );

  res.json({
    success: true,
    message: 'Module removed; existing topics moved to General.',
    data: { subject: subject.toJSON() },
  });
});

export const addTopic = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, userId: req.user._id });
  if (!subject) throw notFound('Subject not found.');

  const moduleName = req.body.moduleName || 'General';
  if (
    moduleName !== 'General' &&
    !subject.modules.some((m) => m.name.toLowerCase() === moduleName.toLowerCase())
  ) {
    subject.modules.push({ name: moduleName, order: subject.modules.length });
    await subject.save();
  }

  const topic = await Topic.create({
    userId: req.user._id,
    subjectId: subject._id,
    moduleName,
    title: req.body.title,
    estimatedMinutes: req.body.estimatedMinutes,
    order: req.body.order,
  });

  res.status(201).json({
    success: true,
    message: 'Topic added.',
    data: { topic: topic.toJSON() },
  });
});

export const updateTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findOne({
    _id: req.params.topicId,
    subjectId: req.params.id,
    userId: req.user._id,
  });
  if (!topic) throw notFound('Topic not found.');

  if (req.body.title !== undefined) topic.title = req.body.title;
  if (req.body.moduleName !== undefined) topic.moduleName = req.body.moduleName;
  if (req.body.estimatedMinutes !== undefined) topic.estimatedMinutes = req.body.estimatedMinutes;
  if (req.body.order !== undefined) topic.order = req.body.order;
  if (req.body.completed !== undefined) {
    topic.completed = req.body.completed;
    topic.completedAt = req.body.completed ? new Date() : null;
  }

  await topic.save();

  res.json({
    success: true,
    message: 'Topic updated.',
    data: { topic: topic.toJSON() },
  });
});

export const deleteTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findOneAndDelete({
    _id: req.params.topicId,
    subjectId: req.params.id,
    userId: req.user._id,
  });
  if (!topic) throw notFound('Topic not found.');

  await Task.updateMany(
    { userId: req.user._id, topicId: topic._id },
    { $set: { topicId: null } }
  );

  res.json({
    success: true,
    message: 'Topic deleted.',
  });
});
