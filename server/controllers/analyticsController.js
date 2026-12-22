import StudySession from '../models/StudySession.js';
import { getAnalyticsReport } from '../services/analyticsService.js';
import { buildCsv } from '../utils/csv.js';
import { addDays, parseDateKey, toDateKey } from '../utils/dates.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const report = await getAnalyticsReport(req.user._id, { from, to });

  res.json({
    success: true,
    data: report,
  });
});

export const exportStudyCsv = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const endDate = to ? parseDateKey(to) : parseDateKey(new Date());
  const endInclusive = new Date(endDate.getTime() + (24 * 60 * 60 * 1000 - 1));
  const startDate = from ? parseDateKey(from) : addDays(endDate, -89);

  const sessions = await StudySession.find({
    userId: req.user._id,
    endedAt: { $gte: startDate, $lte: endInclusive },
  })
    .select('endedAt startedAt mode subjectId taskId durationMinutes notes')
    .populate('subjectId', 'name code')
    .populate('taskId', 'title')
    .sort({ endedAt: -1, _id: -1 })
    .lean();

  const headers = [
    { label: 'Date', value: (r) => toDateKey(r.endedAt) },
    { label: 'Started At (ISO)', value: (r) => new Date(r.startedAt).toISOString() },
    { label: 'Ended At (ISO)', value: (r) => new Date(r.endedAt).toISOString() },
    { label: 'Mode', key: 'mode' },
    { label: 'Subject Code', value: (r) => r.subjectId?.code || 'GEN' },
    { label: 'Subject Name', value: (r) => r.subjectId?.name || 'General Study' },
    { label: 'Linked Task', value: (r) => r.taskId?.title || '' },
    { label: 'Duration (Minutes)', key: 'durationMinutes' },
    { label: 'Duration (Hours)', value: (r) => (r.durationMinutes / 60).toFixed(2) },
    { label: 'Notes', value: (r) => r.notes || '' },
  ];

  const csvContent = buildCsv(headers, sessions);
  const filename = `studysync-study-records-${toDateKey(startDate)}-to-${toDateKey(endDate)}.csv`;

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(csvContent);
});
