import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, Flame, Target, Clock, CheckCircle2, TrendingUp } from 'lucide-react';
import { analyticsApi } from '../services/index.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PageSkeleton } from '../components/ui/Skeleton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { addDaysToKey, extractApiError, toDateKey } from '../utils/formatters.js';

const HEATMAP_LIGHT = ['#E2E8F0', '#CCFBF1', '#5EEAD4', '#14B8A6', '#4F46E5'];
const HEATMAP_DARK = ['#1E293B', '#115E59', '#0D9488', '#14B8A6', '#6366F1'];

export default function AnalyticsPage() {
  const { resolvedTheme } = useTheme();
  const toast = useToast();

  const [preset, setPreset] = useState('30');
  const [from, setFrom] = useState(() => addDaysToKey(toDateKey(new Date()), -29));
  const [to, setTo] = useState(() => toDateKey(new Date()));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const rangeError =
    !from || !to
      ? 'Choose a start date and an end date.'
      : from > to || to > addDaysToKey(from, 365)
        ? 'Choose a date range of 1 to 366 days.'
        : '';
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (rangeError) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    setFailed(false);
    analyticsApi
      .getReport({ from, to })
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (!active) return;
        setFailed(true);
        toast.error(extractApiError(err, 'Could not load analytics report.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [from, to, toast, rangeError, refresh]);

  const retry = (
    <button type="button" className="btn-secondary" onClick={() => setRefresh((n) => n + 1)}>
      Retry report
    </button>
  );

  const applyPreset = (daysStr) => {
    setPreset(daysStr);
    const today = toDateKey(new Date());
    setTo(today);
    setFrom(addDaysToKey(today, -(Number(daysStr) - 1)));
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await analyticsApi.exportCsv({ from, to });
      toast.success('CSV study report downloaded.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to export CSV.'));
    } finally {
      setExporting(false);
    }
  };

  if (loading && !report) return <PageSkeleton />;
  if (!report) {
    return (
      <EmptyState
        action={retry}
        title="Could not load the report"
        description="Check your connection and try again."
      />
    );
  }

  const s = report.summary;
  const gridColor = resolvedTheme === 'dark' ? '#1E293B' : '#E2E8F0';
  const tickColor = resolvedTheme === 'dark' ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: resolvedTheme === 'dark' ? '#0F172A' : '#FFFFFF',
    borderColor: resolvedTheme === 'dark' ? '#334155' : '#E2E8F0',
    borderRadius: 10,
    fontSize: 12,
  };
  const palette = resolvedTheme === 'dark' ? HEATMAP_DARK : HEATMAP_LIGHT;

  // Group 112 heatmap days into 16 columns of 7 rows (GitHub contribution style)
  const heatmapWeeks = [];
  for (let w = 0; w < 16; w += 1) {
    heatmapWeeks.push(report.heatmap.slice(w * 7, w * 7 + 7));
  }

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Analytics &amp; Reports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live metrics computed with MongoDB aggregation pipelines across {report.range.days}{' '}
            days.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['7', '30', '90'].map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={preset === d}
              onClick={() => applyPreset(d)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                preset === d
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {d}d
            </button>
          ))}
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setPreset('custom');
              setFrom(e.target.value);
            }}
            className="input-field w-auto py-1.5 text-xs"
            aria-label="Start date"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => {
              setPreset('custom');
              setTo(e.target.value);
            }}
            className="input-field w-auto py-1.5 text-xs"
            aria-label="End date"
          />
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting || loading || failed || Boolean(rangeError)}
            className="btn-secondary py-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {rangeError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {rangeError} The last successful report is still shown.
        </p>
      )}
      {failed && !rangeError && <div role="alert">This report could not be refreshed. {retry}</div>}
      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Study Hours <Clock className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold">{s.totalHours}h</p>
          <p className="text-[11px] text-slate-400">
            {s.avgDailyMinutes}m avg/day · {s.totalSessions} sessions
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Consistency <TrendingUp className="h-4 w-4 text-tealaccent-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold">{s.consistencyRate}%</p>
          <p className="text-[11px] text-slate-400">Active days in range</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Task Completion <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold">{s.taskCompletionRate}%</p>
          <p className="text-[11px] text-slate-400">
            {s.completedTasks}/{s.totalTasks} backlogs cleared
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Syllabus Done <Target className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold">{s.syllabusCompletionRate}%</p>
          <p className="text-[11px] text-slate-400">
            {s.completedTopics}/{s.totalTopics} topics
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Current Streak <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold">{s.currentStreak}d</p>
          <p className="text-[11px] text-slate-400">Longest: {s.longestStreak} days</p>
        </div>
      </div>

      {/* Daily Study Hours + Planned vs Actual */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Daily Study Hours
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Actual focused hours logged per day
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.dailyStudy}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => d.slice(5)}
                  tick={{ fontSize: 11, fill: tickColor }}
                  minTickGap={18}
                />
                <YAxis unit="h" tick={{ fontSize: 11, fill: tickColor }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} hrs`, 'Studied']} />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#4F46E5"
                  fill="#4F46E5"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Planned vs Actual Weekly Study Time
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Scheduled planner hours compared to completed sessions
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.weeklyStudy}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="weekStart"
                  tickFormatter={(d) => d.slice(5)}
                  tick={{ fontSize: 11, fill: tickColor }}
                />
                <YAxis unit="h" tick={{ fontSize: 11, fill: tickColor }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="plannedHours"
                  name="Planned (h)"
                  fill="#CBD5E1"
                  radius={[4, 4, 0, 0]}
                />
                <Bar dataKey="hours" name="Actual (h)" fill="#14B8A6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Subject distribution + Monthly trends + Backlog burndown */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Subject Time Distribution
          </h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Share of logged minutes per subject
          </p>
          {report.subjectDistribution.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-400">No sessions in this range.</p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={report.subjectDistribution}
                    dataKey="minutes"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {report.subjectDistribution.map((entry) => (
                      <Cell key={entry.subjectId} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val, name) => [`${val} min`, name]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Monthly Study Trends
          </h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            6-month rolling hours studied
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.monthlyStudy}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: tickColor }} />
                <YAxis unit="h" tick={{ fontSize: 11, fill: tickColor }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} hrs`, 'Total']} />
                <Bar dataKey="hours" fill="#4F46E5" radius={[5, 5, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Backlog Reduction Trend
          </h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Open backlog count across the selected window
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={report.backlogTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => d.slice(5)}
                  tick={{ fontSize: 11, fill: tickColor }}
                  minTickGap={22}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: tickColor }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="openBacklogs"
                  name="Open Backlogs"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* GitHub-style Productivity Heatmap */}
      <section className="card p-5">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Productivity Heatmap (Last 16 Weeks)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Each tile represents total study minutes logged on that day
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <span>Less</span>
            {palette.map((color, idx) => (
              <span
                key={idx}
                className="inline-block h-3 w-3 rounded-[3px]"
                style={{ backgroundColor: color }}
              />
            ))}
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5">
                {week.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.minutes} min`}
                    className="h-4 w-4 rounded-[4px] transition hover:scale-110"
                    style={{ backgroundColor: palette[day.level] || palette[0] }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
