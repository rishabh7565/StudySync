import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import StudySession from '../models/StudySession.js';
import Schedule from '../models/Schedule.js';
import Assignment from '../models/Assignment.js';
import Exam from '../models/Exam.js';
import UserPreference from '../models/UserPreference.js';
import { calculateStreaks } from './analyticsService.js';
import { addDays, diffDays, startOfDay, startOfWeekMonday, toDateKey } from '../utils/dates.js';

export async function getDashboardSummary(userId) {
  const now = new Date();
  const todayKey = toDateKey(now);
  const todayStart = startOfDay(now);
  const weekStartKey = toDateKey(startOfWeekMonday(now));
  const sevenDaysAgo = addDays(todayKey, -6);

  const [
    prefs,
    subjects,
    topicAgg,
    pendingTaskCount,
    completedTaskCount,
    overdueTaskCount,
    totalStudyAgg,
    todayStudyAgg,
    weeklyStudyAgg,
    allSessionDates,
    todayScheduleDoc,
    upcomingAssignments,
    upcomingExams,
    recentSessions,
    recentCompletedTopics,
    recentCompletedTasks,
  ] = await Promise.all([
    UserPreference.findOne({ userId }).lean(),
    Subject.find({ userId }).select('name code color difficulty targetDate').sort({ name: 1 }).lean(),
    Topic.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$subjectId',
          total: { $sum: 1 },
          completed: { $sum: { $cond: ['$completed', 1, 0] } },
        },
      },
    ]),
    Task.countDocuments({ userId, status: { $ne: 'completed' } }),
    Task.countDocuments({ userId, status: 'completed' }),
    Task.countDocuments({ userId, status: { $ne: 'completed' }, dueDate: { $lt: todayStart } }),
    StudySession.aggregate([
      { $match: { userId } },
      { $group: { _id: null, totalMinutes: { $sum: '$durationMinutes' }, count: { $sum: 1 } } },
    ]),
    StudySession.aggregate([
      { $match: { userId, endedAt: { $gte: todayStart } } },
      { $group: { _id: null, totalMinutes: { $sum: '$durationMinutes' } } },
    ]),
    StudySession.aggregate([
      { $match: { userId, endedAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$endedAt' } },
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    StudySession.find({ userId }).select('endedAt').lean(),
    Schedule.findOne({ userId, weekStartDate: weekStartKey }).lean(),
    Assignment.find({ userId, status: { $ne: 'submitted' } })
      .populate('subjectId', 'name code color')
      .sort({ dueDate: 1 })
      .limit(6)
      .lean(),
    Exam.find({ userId, examDate: { $gte: todayStart } })
      .populate('subjectId', 'name code color')
      .sort({ examDate: 1 })
      .limit(5)
      .lean(),
    StudySession.find({ userId })
      .populate('subjectId', 'name code color')
      .sort({ endedAt: -1 })
      .limit(5)
      .lean(),
    Topic.find({ userId, completed: true, completedAt: { $ne: null } })
      .populate('subjectId', 'name code color')
      .sort({ completedAt: -1 })
      .limit(5)
      .lean(),
    Task.find({ userId, status: 'completed', completedAt: { $ne: null } })
      .populate('subjectId', 'name code color')
      .sort({ completedAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const topicMap = new Map(topicAgg.map((row) => [String(row._id), row]));
  let totalTopics = 0;
  let completedTopics = 0;

  const subjectProgress = subjects.map((subject) => {
    const t = topicMap.get(String(subject._id)) || { total: 0, completed: 0 };
    totalTopics += t.total;
    completedTopics += t.completed;
    return {
      _id: subject._id,
      name: subject.name,
      code: subject.code,
      color: subject.color,
      difficulty: subject.difficulty,
      totalTopics: t.total,
      completedTopics: t.completed,
      progress: t.total > 0 ? Math.round((t.completed / t.total) * 100) : 0,
    };
  });

  const overallProgress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  // Dense 7-day productivity series
  const weeklyMap = new Map(weeklyStudyAgg.map((r) => [r._id, r]));
  const weeklyProductivity = [];
  for (let i = 0; i < 7; i += 1) {
    const d = addDays(sevenDaysAgo, i);
    const key = toDateKey(d);
    const row = weeklyMap.get(key);
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    weeklyProductivity.push({
      date: key,
      day: dayName,
      minutes: row?.minutes || 0,
      hours: Number(((row?.minutes || 0) / 60).toFixed(2)),
      sessions: row?.sessions || 0,
    });
  }

  // Merge upcoming assignments + exams into unified deadlines panel sorted chronologically
  const upcomingDeadlines = [
    ...upcomingAssignments.map((a) => ({
      id: String(a._id),
      kind: 'assignment',
      title: a.title,
      dueDate: a.dueDate,
      daysRemaining: diffDays(todayKey, a.dueDate),
      isOverdue: new Date(a.dueDate) < todayStart,
      priority: a.priority,
      subject: a.subjectId?.name || 'General',
      color: a.subjectId?.color || '#4F46E5',
    })),
    ...upcomingExams.map((e) => ({
      id: String(e._id),
      kind: 'exam',
      title: e.title,
      dueDate: e.examDate,
      daysRemaining: diffDays(todayKey, e.examDate),
      isOverdue: false,
      priority: 'critical',
      subject: e.subjectId?.name || 'General',
      color: e.subjectId?.color || '#EF4444',
    })),
  ]
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 8);

  // Merge real recent activities sorted newest first
  const recentActivity = [
    ...recentSessions.map((s) => ({
      id: `session_${s._id}`,
      type: 'session',
      title: `Studied ${s.durationMinutes} min${s.subjectId?.name ? ` · ${s.subjectId.name}` : ''}`,
      subtitle: s.notes || `${s.mode} session`,
      color: s.subjectId?.color || '#14B8A6',
      timestamp: s.endedAt,
    })),
    ...recentCompletedTopics.map((t) => ({
      id: `topic_${t._id}`,
      type: 'topic',
      title: `Completed topic: ${t.title}`,
      subtitle: t.subjectId?.name || 'General',
      color: t.subjectId?.color || '#4F46E5',
      timestamp: t.completedAt,
    })),
    ...recentCompletedTasks.map((t) => ({
      id: `task_${t._id}`,
      type: 'task',
      title: `Cleared backlog: ${t.title}`,
      subtitle: t.subjectId?.name || t.type,
      color: '#22C55E',
      timestamp: t.completedAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 8);

  const activeDates = new Set(allSessionDates.map((s) => toDateKey(s.endedAt)));
  const streaks = calculateStreaks(activeDates, now);

  const todaySchedule = (todayScheduleDoc?.slots || [])
    .filter((slot) => slot.date === todayKey)
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const totalMinutes = totalStudyAgg[0]?.totalMinutes || 0;
  const todayMinutes = todayStudyAgg[0]?.totalMinutes || 0;

  return {
    stats: {
      totalSubjects: subjects.length,
      totalTopics,
      completedTopics,
      pendingTopics: totalTopics - completedTopics,
      overallProgress,
      totalStudyMinutes: totalMinutes,
      totalStudyHours: Number((totalMinutes / 60).toFixed(1)),
      todayStudyMinutes: todayMinutes,
      dailyGoalMinutes: prefs?.dailyGoalMinutes || 240,
      pendingTasks: pendingTaskCount,
      completedTasks: completedTaskCount,
      overdueTasks: overdueTaskCount,
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
    },
    todayKey,
    weekStartKey,
    todaySchedule,
    upcomingDeadlines,
    weeklyProductivity,
    subjectProgress,
    recentActivity,
  };
}
