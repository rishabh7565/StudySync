import StudySession from '../models/StudySession.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Task from '../models/Task.js';
import Schedule from '../models/Schedule.js';
import Assignment from '../models/Assignment.js';
import { addDays, parseDateKey, startOfWeekMonday, toDateKey } from '../utils/dates.js';

/**
 * Calculates current and longest study streak (in consecutive days)
 * from a Set of YYYY-MM-DD date keys.
 */
export function calculateStreaks(activeDayKeys, referenceDate = new Date()) {
  if (!activeDayKeys || activeDayKeys.size === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDaysCount: 0 };
  }

  const todayKey = toDateKey(referenceDate);
  const yesterdayKey = toDateKey(addDays(todayKey, -1));

  // Current streak starts from today if studied today, else yesterday if active yesterday
  let currentStreak = 0;
  let cursor = activeDayKeys.has(todayKey)
    ? todayKey
    : activeDayKeys.has(yesterdayKey)
      ? yesterdayKey
      : null;

  while (cursor && activeDayKeys.has(cursor)) {
    currentStreak += 1;
    cursor = toDateKey(addDays(cursor, -1));
  }

  // Longest streak computed from sorted unique dates
  const sorted = Array.from(activeDayKeys).sort();
  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = parseDateKey(sorted[i - 1]);
    const curr = parseDateKey(sorted[i]);
    const diff = Math.round((curr - prev) / (24 * 60 * 60 * 1000));
    if (diff === 1) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else if (diff > 1) {
      run = 1;
    }
  }

  return {
    currentStreak,
    longestStreak,
    activeDaysCount: activeDayKeys.size,
  };
}

export async function getAnalyticsReport(userId, { from, to } = {}) {
  const endDate = to ? parseDateKey(to) : parseDateKey(new Date());
  const endInclusive = new Date(endDate.getTime() + (24 * 60 * 60 * 1000 - 1));
  const startDate = from ? parseDateKey(from) : addDays(endDate, -29);
  const startKey = toDateKey(startDate);
  const endKey = toDateKey(endDate);

  // Heatmap spans 112 days (16 weeks) up to endDate for a crisp contribution grid
  const heatmapStart = addDays(endDate, -111);

  const [
    dailyAgg,
    monthlyAgg,
    subjectTimeAgg,
    allHeatmapAgg,
    subjects,
    topics,
    tasks,
    assignments,
    schedules,
    activeDays,
    completedTasksInRange,
  ] = await Promise.all([
    StudySession.aggregate([
      { $match: { userId, endedAt: { $gte: startDate, $lte: endInclusive } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$endedAt' } },
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    StudySession.aggregate([
      { $match: { userId, endedAt: { $gte: addDays(endDate, -180), $lte: endInclusive } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$endedAt' } },
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    StudySession.aggregate([
      { $match: { userId, endedAt: { $gte: startDate, $lte: endInclusive } } },
      {
        $group: {
          _id: '$subjectId',
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { minutes: -1 } },
    ]),
    StudySession.aggregate([
      { $match: { userId, endedAt: { $gte: heatmapStart, $lte: endInclusive } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$endedAt' } },
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Subject.find({ userId }).select('name code color difficulty').lean(),
    Topic.find({ userId }).select('completed -_id').lean(),
    Task.find({ userId }).select('status createdAt completedAt -_id').lean(),
    Assignment.find({ userId }).select('status -_id').lean(),
    Schedule.find({ userId, slots: { $elemMatch: { date: { $gte: startKey, $lte: endKey } } } })
      .select('slots.date slots.durationMinutes')
      .lean(),
    StudySession.aggregate([
      { $match: { userId } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$endedAt' } } } },
    ]),
    Task.aggregate([
      {
        $match: {
          userId,
          status: 'completed',
          completedAt: { $gte: startDate, $lte: endInclusive },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const subjectMap = new Map(subjects.map((s) => [String(s._id), s]));

  // Build dense daily study series + planned vs actual
  const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
  const plannedByDay = new Map();
  for (const schedule of schedules) {
    for (const slot of schedule.slots || []) {
      if (slot.date >= startKey && slot.date <= endKey) {
        plannedByDay.set(slot.date, (plannedByDay.get(slot.date) || 0) + (slot.durationMinutes || 0));
      }
    }
  }

  const dailyStudy = [];
  const totalDays = Math.max(1, Math.round((endDate - startDate) / (24 * 60 * 60 * 1000)) + 1);
  const cappedDays = Math.min(totalDays, 366);
  for (let i = 0; i < cappedDays; i += 1) {
    const key = toDateKey(addDays(startDate, i));
    const actualRow = dailyMap.get(key);
    const actualMinutes = actualRow?.minutes || 0;
    const plannedMinutes = plannedByDay.get(key) || 0;
    dailyStudy.push({
      date: key,
      minutes: actualMinutes,
      hours: Number((actualMinutes / 60).toFixed(2)),
      plannedMinutes,
      plannedHours: Number((plannedMinutes / 60).toFixed(2)),
      sessions: actualRow?.sessions || 0,
    });
  }

  // Group daily study into ISO/Monday-aligned weeks
  const weeklyMap = new Map();
  for (const row of dailyStudy) {
    const wk = toDateKey(startOfWeekMonday(row.date));
    const current = weeklyMap.get(wk) || { weekStart: wk, minutes: 0, plannedMinutes: 0, sessions: 0 };
    current.minutes += row.minutes;
    current.plannedMinutes += row.plannedMinutes;
    current.sessions += row.sessions;
    weeklyMap.set(wk, current);
  }
  const weeklyStudy = Array.from(weeklyMap.values()).map((w) => ({
    ...w,
    hours: Number((w.minutes / 60).toFixed(2)),
    plannedHours: Number((w.plannedMinutes / 60).toFixed(2)),
  }));

  const monthlyStudy = monthlyAgg.map((m) => ({
    month: m._id,
    minutes: m.minutes,
    hours: Number((m.minutes / 60).toFixed(2)),
    sessions: m.sessions,
  }));

  // Subject-wise time distribution
  const subjectDistribution = subjectTimeAgg.map((row) => {
    const subject = row._id ? subjectMap.get(String(row._id)) : null;
    return {
      subjectId: row._id ? String(row._id) : 'general',
      name: subject?.name || 'General Study',
      code: subject?.code || 'GEN',
      color: subject?.color || '#64748B',
      minutes: row.minutes,
      hours: Number((row.minutes / 60).toFixed(2)),
      sessions: row.sessions,
    };
  });

  // Backlog reduction trend: remaining open backlog count on each day of range
  const completedCountByDay = new Map(completedTasksInRange.map((r) => [r._id, r.count]));
  const backlogTrend = buildBacklogTrend(tasks, dailyStudy, completedCountByDay);

  // Heatmap (last 112 days)
  const heatmapMap = new Map(allHeatmapAgg.map((r) => [r._id, r.minutes]));
  const heatmap = [];
  for (let i = 0; i < 112; i += 1) {
    const key = toDateKey(addDays(heatmapStart, i));
    const minutes = heatmapMap.get(key) || 0;
    let level = 0;
    if (minutes > 0 && minutes < 45) level = 1;
    else if (minutes >= 45 && minutes < 120) level = 2;
    else if (minutes >= 120 && minutes < 240) level = 3;
    else if (minutes >= 240) level = 4;
    heatmap.push({ date: key, minutes, level });
  }

  // Overall study consistency & streak (all dates with study sessions)
  const allActiveDates = new Set(activeDays.map(day => day._id));
  const streaks = calculateStreaks(allActiveDates, new Date());

  // Academic summary stats
  const totalMinutesInRange = dailyStudy.reduce((s, d) => s + d.minutes, 0);
  const totalPlannedInRange = dailyStudy.reduce((s, d) => s + d.plannedMinutes, 0);
  const totalSessionsInRange = dailyStudy.reduce((s, d) => s + d.sessions, 0);
  const totalTopics = topics.length;
  const completedTopics = topics.filter((t) => t.completed).length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const submittedAssignments = assignments.filter((a) => a.status === 'submitted').length;
  const consistencyRate = Math.round(
    (dailyStudy.filter((d) => d.minutes > 0).length / Math.max(1, dailyStudy.length)) * 100
  );

  return {
    range: { from: startKey, to: endKey, days: cappedDays },
    summary: {
      totalMinutes: totalMinutesInRange,
      totalHours: Number((totalMinutesInRange / 60).toFixed(1)),
      totalPlannedMinutes: totalPlannedInRange,
      totalPlannedHours: Number((totalPlannedInRange / 60).toFixed(1)),
      totalSessions: totalSessionsInRange,
      avgDailyMinutes: Math.round(totalMinutesInRange / Math.max(1, dailyStudy.length)),
      taskCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      syllabusCompletionRate: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      assignmentCompletionRate:
        assignments.length > 0 ? Math.round((submittedAssignments / assignments.length) * 100) : 0,
      consistencyRate,
      completedTasks,
      totalTasks,
      completedTopics,
      totalTopics,
      submittedAssignments,
      totalAssignments: assignments.length,
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
    },
    dailyStudy,
    weeklyStudy,
    monthlyStudy,
    subjectDistribution,
    backlogTrend,
    heatmap,
  };
}

// Record each opening and closing date once, then walk the visible days in order.
export function buildBacklogTrend(tasks, days, completions = new Map()) {
  if (!days.length) return [];
  const changes = new Map();
  const first = days[0].date;
  function change(key, delta) {
    const date = key < first ? first : key;
    changes.set(date, (changes.get(date) || 0) + delta);
  }
  for (const task of tasks) {
    if (task.status === 'completed' && !task.completedAt) continue;
    const created = toDateKey(task.createdAt);
    if (task.status === 'completed') {
      const closed = toDateKey(task.completedAt);
      if (closed <= created) continue;
      change(closed, -1);
    }
    change(created, 1);
  }
  let open = 0;
  return days.map(({date}) => {
    open += changes.get(date) || 0;
    return {date, openBacklogs: open, completedToday: completions.get(date) || 0};
  });
}
