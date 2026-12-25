import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  ListTodo,
  CalendarClock,
  Timer,
  Plus,
  ArrowRight,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { dashboardApi } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { PageSkeleton } from '../components/ui/Skeleton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { PriorityBadge } from '../components/ui/Badge.jsx';
import {
  extractApiError,
  formatClockFromMinutes,
  formatMinutes,
  formatRelativeTime,
  getDaysRemainingLabel,
} from '../utils/formatters.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    dashboardApi
      .getSummary()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load dashboard.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageSkeleton />;

  if (error) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Could not load dashboard"
        description={error}
        action={
          <button type="button" onClick={() => window.location.reload()} className="btn-primary">
            Retry
          </button>
        }
      />
    );
  }

  const stats = data.stats;
  const firstName = user?.name?.split(' ')[0] || 'Student';
  const goalPct = Math.min(
    100,
    Math.round((stats.todayStudyMinutes / Math.max(1, stats.dailyGoalMinutes)) * 100)
  );
  const gridColor = resolvedTheme === 'dark' ? '#1E293B' : '#E2E8F0';
  const tickColor = resolvedTheme === 'dark' ? '#94A3B8' : '#64748B';

  const kpis = [
    {
      label: 'Total Subjects',
      value: stats.totalSubjects,
      sub: `${stats.overallProgress}% overall syllabus`,
      icon: BookOpen,
      tone: 'bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-300',
    },
    {
      label: 'Topics Completed',
      value: `${stats.completedTopics}/${stats.totalTopics}`,
      sub: `${stats.pendingTopics} pending topics`,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    {
      label: 'Total Study Hours',
      value: `${stats.totalStudyHours}h`,
      sub: `${formatMinutes(stats.todayStudyMinutes)} logged today`,
      icon: Clock,
      tone: 'bg-tealaccent-50 text-tealaccent-600 dark:bg-teal-950/60 dark:text-teal-300',
    },
    {
      label: 'Study Streak',
      value: `${stats.currentStreak}d`,
      sub: `Best: ${stats.longestStreak} days`,
      icon: Flame,
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & quick actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {firstName}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Daily goal progress: {formatMinutes(stats.todayStudyMinutes)} of{' '}
            {formatMinutes(stats.dailyGoalMinutes)} ({goalPct}%)
            {stats.overdueTasks > 0 && (
              <span className="ml-2 font-medium text-red-600 dark:text-red-400">
                · {stats.overdueTasks} overdue backlog{stats.overdueTasks > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/backlogs" className="btn-secondary">
            <Plus className="h-4 w-4" />
            Add Backlog
          </Link>
          <Link to="/timer" className="btn-secondary">
            <Timer className="h-4 w-4" />
            Focus Timer
          </Link>
          <Link to="/scheduler" className="btn-primary">
            <CalendarClock className="h-4 w-4" />
            Smart Schedule
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {item.label}
                </p>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Main row: Weekly chart + Today's schedule */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Weekly Productivity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Actual study hours logged over the last 7 days
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Full report <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weeklyProductivity}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: tickColor }}
                  axisLine={false}
                  tickLine={false}
                  unit="h"
                />
                <Tooltip
                  cursor={{ fill: resolvedTheme === 'dark' ? 'rgba(148,163,184,0.08)' : 'rgba(79,70,229,0.06)' }}
                  contentStyle={{
                    backgroundColor: resolvedTheme === 'dark' ? '#0F172A' : '#FFFFFF',
                    borderColor: resolvedTheme === 'dark' ? '#334155' : '#E2E8F0',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                  formatter={(value) => [`${value} hrs`, 'Study Time']}
                />
                <Bar dataKey="hours" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card flex flex-col p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Today&apos;s Study Schedule
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{data.todayKey}</p>
            </div>
            <Link
              to="/scheduler"
              className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Manage
            </Link>
          </div>

          {data.todaySchedule.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <CalendarClock className="mb-2 h-6 w-6 text-slate-400" />
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                No slots scheduled today
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Generate a plan from your pending backlogs and exams.
              </p>
              <Link to="/scheduler" className="btn-primary mt-3 px-3 py-1.5 text-xs">
                Generate Schedule
              </Link>
            </div>
          ) : (
            <ul className="space-y-2.5 overflow-y-auto">
              {data.todaySchedule.map((slot) => (
                <li
                  key={slot.slotId}
                  className="flex items-start gap-3 rounded-lg border border-slate-200/70 p-3 dark:border-slate-800"
                >
                  <span
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slot.subjectColor || '#4F46E5' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {slot.title}
                      </p>
                      {slot.locked && <Lock className="h-3 w-3 shrink-0 text-slate-400" />}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {formatClockFromMinutes(slot.startMinutes)} –{' '}
                      {formatClockFromMinutes(slot.endMinutes)} · {slot.subjectName}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <PriorityBadge priority={slot.priority} />
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        Score {slot.priorityScore}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Secondary row: Subject progress + Deadlines + Recent activity */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Subject-wise progress */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Subject Progress
            </h3>
            <Link
              to="/subjects"
              className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Subjects
            </Link>
          </div>
          {data.subjectProgress.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No subjects yet"
              description="Add your semester subjects to track syllabus completion."
              action={
                <Link to="/subjects" className="btn-secondary text-xs">
                  Add Subject
                </Link>
              }
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subjectProgress} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: tickColor }} />
                  <YAxis
                    type="category"
                    dataKey="code"
                    width={54}
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: resolvedTheme === 'dark' ? '#0F172A' : '#FFFFFF',
                      borderColor: resolvedTheme === 'dark' ? '#334155' : '#E2E8F0',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                    formatter={(value, _name, item) => [
                      `${value}% (${item.payload.completedTopics}/${item.payload.totalTopics} topics)`,
                      item.payload.name,
                    ]}
                  />
                  <Bar dataKey="progress" radius={[0, 6, 6, 0]} maxBarSize={20}>
                    {data.subjectProgress.map((entry) => (
                      <Cell key={entry._id} fill={entry.color || '#4F46E5'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Upcoming deadlines */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Upcoming Deadlines
            </h3>
            <Link
              to="/tracker"
              className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Tracker
            </Link>
          </div>
          {data.upcomingDeadlines.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="All caught up"
              description="No pending assignments or upcoming exams recorded."
            />
          ) : (
            <ul className="space-y-2.5">
              {data.upcomingDeadlines.slice(0, 6).map((item) => (
                <li
                  key={`${item.kind}_${item.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 px-3 py-2.5 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.subject} · {item.kind === 'exam' ? 'Exam' : 'Assignment'}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                      item.daysRemaining < 0
                        ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                        : item.daysRemaining <= 3
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {getDaysRemainingLabel(item.daysRemaining)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent activity */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h3>
            <span className="text-xs text-slate-400">{stats.pendingTasks} open tasks</span>
          </div>
          {data.recentActivity.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No activity yet"
              description="Complete a topic, clear a backlog task, or finish a Pomodoro session."
            />
          ) : (
            <ul className="space-y-3">
              {data.recentActivity.map((act) => (
                <li key={act.id} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: act.color || '#4F46E5' }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                      {act.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {act.subtitle} · {formatRelativeTime(act.timestamp)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
