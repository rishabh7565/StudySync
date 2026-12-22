import Note from '../models/Note.js';
import { assertSubjectOwnership } from '../utils/ownership.js';
import { notFound } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listNotes = asyncHandler(async (req, res) => {
  const { subjectId, tag, search, pinned } = req.query;
  const query = { userId: req.user._id };

  if (subjectId && subjectId !== 'all') query.subjectId = subjectId;
  if (tag && tag !== 'all') query.tags = String(tag).trim().toLowerCase();
  if (pinned === 'true') query.pinned = true;

  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [{ title: regex }, { content: regex }, { tags: regex }];
  }

  const [notes, tagAgg] = await Promise.all([
    Note.find(query)
      .populate('subjectId', 'name code color')
      .sort({ pinned: -1, updatedAt: -1 })
      .lean(),
    Note.aggregate([
      { $match: { userId: req.user._id } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 30 },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      notes,
      availableTags: tagAgg.map((t) => ({ tag: t._id, count: t.count })),
    },
  });
});

export const createNote = asyncHandler(async (req, res) => {
  await assertSubjectOwnership(req.user._id, req.body.subjectId);

  const created = await Note.create({
    ...req.body,
    userId: req.user._id,
  });

  const note = await Note.findById(created._id).populate('subjectId', 'name code color');

  res.status(201).json({
    success: true,
    message: 'Note created.',
    data: { note },
  });
});

export const updateNote = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, userId: req.user._id });
  if (!note) throw notFound('Note not found.');

  if (req.body.subjectId !== undefined) {
    await assertSubjectOwnership(req.user._id, req.body.subjectId);
  }

  Object.assign(note, req.body);
  await note.save();

  const populated = await Note.findById(note._id).populate('subjectId', 'name code color');

  res.json({
    success: true,
    message: 'Note updated.',
    data: { note: populated },
  });
});

export const deleteNote = asyncHandler(async (req, res) => {
  const deleted = await Note.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) throw notFound('Note not found.');

  res.json({
    success: true,
    message: 'Note deleted.',
  });
});
