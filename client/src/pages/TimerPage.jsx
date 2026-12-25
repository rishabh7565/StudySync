import { useCallback, useEffect, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { sessionApi, subjectApi, taskApi } from '../services/index.js';
import { useTimer } from '../context/TimerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/ui/Modal.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Badge from '../components/ui/Badge.jsx';
import { extractApiError, formatMinutes, formatRelativeTime } from '../utils/formatters.js';

const MODE_BUTTONS = [
  { key: 'focus', label: 'Focus' },
  { key: 'shortBreak', label: 'Short Break' },
  { key: 'longBreak', label: 'Long Break' },
];

export default function TimerPage() {
  const timer = useTimer();
  const toast = useToast();

  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({ todayMinutes: 0, todaySessions: 0, totalMinutes: 0 });
  const [savingManual, setSavingManual] = useState(false);
  const [customInput, setCustomInput] = useState(45);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({ subjectId: '', durationMinutes: 30, notes: '' });

  const loadHistory = useCallback(async () => {
    try {
      const data = await sessionApi.list({ limit: 25 });
      setHistory(data.sessions);
      setSummary(data.summary);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load study history.'));
    }
  }, [toast]);

  useEffect(() => {
    subjectApi
      .list()
      .then(setSubjects)
      .catch(() => {});
    taskApi
      .list({ filter: 'active' })
      .then((r) => setTasks(r.tasks || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, timer.lastCompletedTick]);

  const mins = String(Math.floor(timer.remainingSeconds / 60)).padStart(2, '0');
  const secs = String(timer.remainingSeconds % 60).padStart(2, '0');

  // SVG Ring math
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timer.progress / 100) * circumference;

  const handleManualLog = async (e) => {
    e.preventDefault();
    if (savingManual) return;
    setSavingManual(true);
    try {
      await sessionApi.create({
        subjectId: manualForm.subjectId || null,
        mode: 'manual',
        durationMinutes: Number(manualForm.durationMinutes) || 30,
        notes: manualForm.notes.trim(),
        clientSessionId: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      });
      toast.success('Manual study session logged.');
      setManualOpen(false);
      setManualForm({ subjectId: '', durationMinutes: 30, notes: '' });
      loadHistory();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingManual(false);
    }
  };

  const handleDeleteSession = async (id) => {
    try {
      await sessionApi.remove(id);
      toast.success('Session removed.');
      loadHistory();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const strokeColor =
    timer.mode === 'shortBreak' || timer.mode === 'longBreak' ? '#14B8A6' : '#4F46E5';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Pomodoro Study Timer
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            The timer survives a refresh. Completed focus sessions appear in your study history.
          </p>
        </div>
        <button type="button" onClick={() => setManualOpen(true)} className="btn-secondary">
          <Plus className="h-4 w-4" />
          Log Manual Session
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Timer Card */}
        <section className="card flex flex-col items-center p-6 sm:p-8 lg:col-span-7">
          {/* Mode presets */}
          <div className="flex flex-wrap justify-center gap-2">
            {MODE_BUTTONS.map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => timer.selectMode(btn.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  timer.mode === btn.key
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {btn.label} ({timer.getModeMinutes(btn.key)}m)
              </button>
            ))}
          </div>

          {/* Circular Progress Ring */}
          <div className="relative my-8 flex h-60 w-60 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-slate-100 dark:text-slate-800"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={strokeColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: 'stroke-dashoffset 0.35s linear' }}
              />
            </svg>
            <div className="absolute text-center">
              <p className="font-mono text-5xl font-semibold tracking-tight text-slate-900 dark:text-white">
                {mins}:{secs}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">
                {timer.mode === 'shortBreak'
                  ? 'Short Break'
                  : timer.mode === 'longBreak'
                    ? 'Long Break'
                    : timer.mode === 'custom'
                      ? 'Custom Focus'
                      : 'Deep Focus'}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={timer.isRunning ? timer.pause : timer.start}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              {timer.isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timer.isRunning
                ? 'Pause'
                : timer.remainingSeconds < timer.durationMinutes * 60 && timer.remainingSeconds > 0
                  ? 'Resume'
                  : 'Start'}
            </button>
            <button
              type="button"
              onClick={timer.reset}
              className="btn-secondary p-2.5"
              aria-label="Reset timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => timer.setSoundEnabled((v) => !v)}
              className="btn-secondary p-2.5"
              aria-label={timer.soundEnabled ? 'Mute chime' : 'Enable chime'}
              title={timer.soundEnabled ? 'Sound chime ON' : 'Sound chime OFF'}
            >
              {timer.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-brand-600" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
          </div>

          {/* Custom duration */}
          <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
            <label htmlFor="custom-mins" className="text-xs text-slate-500 dark:text-slate-400">
              Custom (min):
            </label>
            <input
              id="custom-mins"
              type="number"
              min="1"
              max="180"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="input-field w-20 py-1.5 text-center"
            />
            <button
              type="button"
              disabled={
                !Number.isInteger(Number(customInput)) ||
                Number(customInput) < 1 ||
                Number(customInput) > 180
              }
              onClick={() => timer.setCustomMinutes(Number(customInput))}
              className="btn-secondary py-1.5 text-xs"
            >
              Apply
            </button>
          </div>

          {/* Link subject / task / notes */}
          <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="timer-subject" className="label">
                Subject
              </label>
              <select
                id="timer-subject"
                value={timer.subjectId}
                onChange={(e) => timer.setSubjectId(e.target.value)}
                className="input-field"
              >
                <option value="">General Study</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="timer-task" className="label">
                Backlog task (optional)
              </label>
              <select
                id="timer-task"
                value={timer.taskId}
                onChange={(e) => timer.setTaskId(e.target.value)}
                className="input-field"
              >
                <option value="">None</option>
                {tasks.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 w-full">
            <label htmlFor="timer-notes" className="label">
              Focus goal / notes
            </label>
            <input
              id="timer-notes"
              maxLength={400}
              type="text"
              value={timer.notes}
              onChange={(e) => timer.setNotes(e.target.value)}
              placeholder="e.g., Solve 4 DP memoization problems"
              className="input-field"
            />
          </div>
        </section>

        {/* Right column: Summary + History */}
        <section className="space-y-4 lg:col-span-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="card p-4">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Today</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
                {formatMinutes(summary.todayMinutes)}
              </p>
              <p className="text-[11px] text-slate-400">{summary.todaySessions} sessions</p>
            </div>
            <div className="card p-4">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">All Time</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
                {formatMinutes(summary.totalMinutes)}
              </p>
              <p className="text-[11px] text-slate-400">
                <CheckCircle2 className="mr-1 inline h-3 w-3 text-emerald-500" />
                {timer.completedCount} completed here
              </p>
            </div>
          </div>

          <div className="card p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
              Recent Study History
            </h3>
            {history.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="No sessions logged yet"
                description="Finish a focus block or log a manual session to start tracking trends."
              />
            ) : (
              <ul className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                {history.map((session) => (
                  <li key={session._id} className="flex items-start justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                          {session.durationMinutes}m
                        </span>
                        <Badge variant="brand">{session.mode}</Badge>
                        {session.subjectId && (
                          <span className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                            {session.subjectId.code}
                          </span>
                        )}
                      </div>
                      {session.notes && (
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {session.notes}
                        </p>
                      )}
                      <p className="text-[10px] text-slate-400">
                        {formatRelativeTime(session.endedAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(session._id)}
                      className="rounded p-1 text-slate-400 hover:text-red-600"
                      aria-label="Delete study session"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Manual log modal */}
      <Modal
        open={manualOpen}
        onClose={savingManual ? undefined : () => setManualOpen(false)}
        title="Log Manual Study Session"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleManualLog} className="space-y-4">
          <div>
            <label htmlFor="man-sub" className="label">
              Subject
            </label>
            <select
              id="man-sub"
              value={manualForm.subjectId}
              onChange={(e) => setManualForm((f) => ({ ...f, subjectId: e.target.value }))}
              className="input-field"
            >
              <option value="">General Study</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="man-mins" className="label">
              Duration (minutes)
            </label>
            <input
              id="man-mins"
              required
              type="number"
              min="1"
              max="600"
              value={manualForm.durationMinutes}
              onChange={(e) => setManualForm((f) => ({ ...f, durationMinutes: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="man-notes" className="label">
              Notes (optional)
            </label>
            <input
              id="man-notes"
              maxLength={400}
              type="text"
              placeholder="Library revision block"
              value={manualForm.notes}
              onChange={(e) => setManualForm((f) => ({ ...f, notes: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={savingManual}
              onClick={() => setManualOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={savingManual} className="btn-primary">
              {savingManual ? 'Saving...' : 'Save Session'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
