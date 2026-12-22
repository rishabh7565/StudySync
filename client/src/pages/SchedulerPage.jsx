import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Edit3,
  Info,
} from 'lucide-react';
import { scheduleApi } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/ui/Modal.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Badge, { PriorityBadge } from '../components/ui/Badge.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import {
  addDaysToKey,
  extractApiError,
  formatClockFromMinutes,
  formatHHMM,
  formatMinutes,
  getMondayDateKey,
  getLocalDateKey,
} from '../utils/formatters.js';

function hhmmToMinutes(str) {
  const [h, m] = String(str || '09:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatDayHeader(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
    dayNum: dt.toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  };
}

export default function SchedulerPage() {
  const { preferences } = useAuth();
  const toast = useToast();

  const [weekStart, setWeekStart] = useState(() => getMondayDateKey(new Date()));
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const [config, setConfig] = useState({
    dailyCapMinutes: 240,
    preferredStartHour: 9,
    preferredEndHour: 22,
    maxSessionMinutes: 90,
    breakMinutes: 15,
  });

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [editSlotForm, setEditSlotForm] = useState(null);
  const [slotSaving, setSlotSaving] = useState(false);

  useEffect(() => {
    if (preferences) {
      setConfig({
        dailyCapMinutes: preferences.dailyGoalMinutes || 240,
        preferredStartHour: preferences.preferredStartHour ?? 9,
        preferredEndHour: preferences.preferredEndHour ?? 22,
        maxSessionMinutes: preferences.maxSessionMinutes || 90,
        breakMinutes: preferences.breakMinutes || 15,
      });
    }
  }, [preferences]);

  const loadWeek = useCallback(async () => {
    setLoading(true);
    try {
      const data = await scheduleApi.get(weekStart);
      setSchedule(data.schedule);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load weekly schedule.'));
    } finally {
      setLoading(false);
    }
  }, [weekStart, toast]);

  useEffect(() => {
    loadWeek();
  }, [loadWeek]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await scheduleApi.generate({
        weekStartDate: weekStart,
        days: 7,
        today: getLocalDateKey(),
        dailyCapMinutes: Number(config.dailyCapMinutes),
        preferredStartHour: Number(config.preferredStartHour),
        preferredEndHour: Number(config.preferredEndHour),
        maxSessionMinutes: Number(config.maxSessionMinutes),
        breakMinutes: Number(config.breakMinutes),
      });
      setSchedule(res.schedule);
      toast.success(
        `Generated ${res.schedule.slots.length} session(s). Locked slots were preserved.`
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to generate schedule.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleReschedule = async () => {
    setRescheduling(true);
    try {
      const res = await scheduleApi.reschedule(weekStart, getLocalDateKey());
      setSchedule(res.schedule);
      toast.success('Incomplete and missed tasks rescheduled.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setRescheduling(false);
    }
  };

  const handleSlotAction = async (slot, payload, message) => {
    try {
      const res = await scheduleApi.updateSlot(weekStart, slot.slotId, payload);
      setSchedule(res.schedule);
      if (selectedSlot?.slotId === slot.slotId) {
        const refreshed = res.schedule.slots.find((s) => s.slotId === slot.slotId);
        setSelectedSlot(refreshed || null);
      }
      if (message) toast.success(message);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const openEditSlot = (slot) => {
    setEditSlotForm({
      slotId: slot.slotId,
      title: slot.title,
      date: slot.date,
      startTime: formatHHMM(slot.startMinutes),
      endTime: formatHHMM(slot.endMinutes),
      locked: slot.locked,
    });
  };

  const saveEditSlot = async (e) => {
    e.preventDefault();
    if (!editSlotForm) return;
    setSlotSaving(true);
    try {
      const res = await scheduleApi.updateSlot(weekStart, editSlotForm.slotId, {
        date: editSlotForm.date,
        startMinutes: hhmmToMinutes(editSlotForm.startTime),
        endMinutes: hhmmToMinutes(editSlotForm.endTime),
        locked: editSlotForm.locked,
      });
      setSchedule(res.schedule);
      setEditSlotForm(null);
      setSelectedSlot(null);
      toast.success('Study block moved and locked.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSlotSaving(false);
    }
  };

  const dayKeys = Array.from({ length: 7 }, (_, i) => addDaysToKey(weekStart, i));
  const todayKey = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Smart Study Scheduler
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Weighted priority scoring + Binary Max-Heap + greedy non-overlapping interval allocation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setWeekStart((w) => addDaysToKey(w, -7))}
              className="p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 font-mono text-xs font-medium text-slate-700 dark:text-slate-200">
              {weekStart}
            </span>
            <button
              type="button"
              onClick={() => setWeekStart((w) => addDaysToKey(w, 7))}
              className="p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {schedule && (
            <button
              type="button"
              onClick={handleReschedule}
              disabled={rescheduling}
              className="btn-secondary"
            >
              <RefreshCw className={`h-4 w-4 ${rescheduling ? 'animate-spin' : ''}`} />
              Reschedule Missed
            </button>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="btn-primary"
          >
            <Sparkles className="h-4 w-4" />
            {generating ? 'Generating...' : schedule ? 'Regenerate Plan' : 'Generate Schedule'}
          </button>
        </div>
      </div>

      {/* Controls strip */}
      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="cfg-cap" className="label">
            Daily cap (min)
          </label>
          <input
            id="cfg-cap"
            type="number"
            min="30"
            max="960"
            step="30"
            value={config.dailyCapMinutes}
            onChange={(e) => setConfig((c) => ({ ...c, dailyCapMinutes: e.target.value }))}
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="cfg-start" className="label">
            Start hour (0–23)
          </label>
          <input
            id="cfg-start"
            type="number"
            min="0"
            max="22"
            value={config.preferredStartHour}
            onChange={(e) => setConfig((c) => ({ ...c, preferredStartHour: e.target.value }))}
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="cfg-end" className="label">
            End hour (1–24)
          </label>
          <input
            id="cfg-end"
            type="number"
            min="1"
            max="24"
            value={config.preferredEndHour}
            onChange={(e) => setConfig((c) => ({ ...c, preferredEndHour: e.target.value }))}
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="cfg-max" className="label">
            Max session (min)
          </label>
          <input
            id="cfg-max"
            type="number"
            min="25"
            max="180"
            step="15"
            value={config.maxSessionMinutes}
            onChange={(e) => setConfig((c) => ({ ...c, maxSessionMinutes: e.target.value }))}
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="cfg-break" className="label">
            Break gap (min)
          </label>
          <input
            id="cfg-break"
            type="number"
            min="5"
            max="60"
            step="5"
            value={config.breakMinutes}
            onChange={(e) => setConfig((c) => ({ ...c, breakMinutes: e.target.value }))}
            className="input-field"
          />
        </div>
      </div>

      {/* Warnings & overload detection */}
      {schedule?.warnings?.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                Workload &amp; Deadline Notices
              </p>
              <ul className="list-disc space-y-0.5 pl-4 text-xs text-amber-800 dark:text-amber-300">
                {schedule.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Weekly planner grid */}
      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-7">
          {dayKeys.map((k) => (
            <div key={k} className="card space-y-2 p-3">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      ) : !schedule || schedule.slots.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No study plan for this week yet"
          description="Click Generate Schedule to run the weighted priority Max-Heap allocator across your pending backlogs and exam dates."
          action={
            <button type="button" onClick={handleGenerate} className="btn-primary">
              <Sparkles className="h-4 w-4" />
              Generate Smart Schedule
            </button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
          {dayKeys.map((dayKey) => {
            const { weekday, dayNum } = formatDayHeader(dayKey);
            const daySlots = schedule.slots
              .filter((s) => s.date === dayKey)
              .sort((a, b) => a.startMinutes - b.startMinutes);
            const totalMin = daySlots.reduce((sum, s) => sum + s.durationMinutes, 0);
            const isToday = dayKey === todayKey;

            return (
              <section
                key={dayKey}
                className={`card flex min-h-[260px] flex-col p-3 ${
                  isToday ? 'ring-2 ring-brand-500/40' : ''
                }`}
              >
                <div className="mb-3 flex items-baseline justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <div>
                    <p
                      className={`text-xs font-semibold ${
                        isToday ? 'text-brand-600 dark:text-brand-400' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {weekday}
                    </p>
                    <p className="text-[11px] text-slate-400">{dayNum}</p>
                  </div>
                  <span className="font-mono text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {formatMinutes(totalMin)}
                  </span>
                </div>

                {daySlots.length === 0 ? (
                  <p className="flex flex-1 items-center justify-center text-center text-[11px] text-slate-400">
                    Open day
                  </p>
                ) : (
                  <div className="space-y-2">
                    {daySlots.map((slot) => (
                      <button
                        key={slot.slotId}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`w-full rounded-lg border p-2.5 text-left transition hover:shadow-sm ${
                          slot.status === 'completed'
                            ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                            : slot.status === 'missed'
                              ? 'border-red-200 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/20'
                              : 'border-slate-200 bg-slate-50/70 hover:border-brand-300 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-brand-700'
                        }`}
                        style={{ borderLeftWidth: '3px', borderLeftColor: slot.subjectColor || '#4F46E5' }}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            {formatClockFromMinutes(slot.startMinutes)}
                          </span>
                          <div className="flex items-center gap-1">
                            {slot.locked && <Lock className="h-3 w-3 text-slate-500" />}
                            <span className="rounded bg-white px-1 font-mono text-[9px] font-semibold text-brand-700 dark:bg-slate-900 dark:text-brand-300">
                              {slot.priorityScore}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-slate-900 dark:text-white">
                          {slot.title}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                          {slot.durationMinutes}m
                          {slot.totalParts > 1 ? ` · Part ${slot.partIndex}/${slot.totalParts}` : ''}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Unscheduled tasks table */}
      {schedule?.unscheduledTasks?.length > 0 && (
        <section className="card p-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            Unscheduled Overflow ({schedule.unscheduledTasks.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2 pr-4 font-medium">Task</th>
                  <th className="pb-2 pr-4 font-medium">Remaining</th>
                  <th className="pb-2 pr-4 font-medium">Priority Score</th>
                  <th className="pb-2 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {schedule.unscheduledTasks.map((t, idx) => (
                  <tr key={`${t.taskId}_${idx}`}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{t.title}</td>
                    <td className="py-2.5 pr-4 font-mono">{formatMinutes(t.remainingMinutes)}</td>
                    <td className="py-2.5 pr-4 font-mono">{t.priorityScore}</td>
                    <td className="py-2.5 text-slate-500 dark:text-slate-400">{t.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Slot Detail & Explanation Modal */}
      <Modal
        open={Boolean(selectedSlot)}
        onClose={() => setSelectedSlot(null)}
        title={selectedSlot?.title || 'Study Slot'}
        description={
          selectedSlot
            ? `${selectedSlot.date} · ${formatClockFromMinutes(selectedSlot.startMinutes)} – ${formatClockFromMinutes(selectedSlot.endMinutes)} (${selectedSlot.durationMinutes} min)`
            : ''
        }
      >
        {selectedSlot && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">{selectedSlot.subjectName}</Badge>
              <PriorityBadge priority={selectedSlot.priority} />
              <Badge variant={selectedSlot.status === 'completed' ? 'success' : selectedSlot.status === 'missed' ? 'danger' : 'teal'}>
                {selectedSlot.status}
              </Badge>
              {selectedSlot.locked && <Badge variant="warning">Locked</Badge>}
            </div>

            <div className="card-muted p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  <Info className="h-3.5 w-3.5 text-brand-600" />
                  Why this task scored {selectedSlot.priorityScore}/100
                </span>
              </div>
              {selectedSlot.explanation?.length > 0 ? (
                <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                  {selectedSlot.explanation.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Manually placed or locked session.</p>
              )}

              {selectedSlot.scoreBreakdown && (
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {[
                    ['Urgency', selectedSlot.scoreBreakdown.urgency],
                    ['Exam', selectedSlot.scoreBreakdown.examProximity],
                    ['Priority', selectedSlot.scoreBreakdown.userPriority],
                    ['Difficulty', selectedSlot.scoreBreakdown.difficulty],
                    ['Syllabus', selectedSlot.scoreBreakdown.remainingSyllabus],
                    ['Missed', selectedSlot.scoreBreakdown.missedPenalty],
                  ].map(([label, val]) => (
                    <div key={label} className="rounded-lg bg-white p-2 dark:bg-slate-900">
                      <p className="text-[10px] text-slate-400">{label}</p>
                      <p className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                        +{val ?? 0}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  handleSlotAction(
                    selectedSlot,
                    { locked: !selectedSlot.locked },
                    selectedSlot.locked ? 'Slot unlocked.' : 'Slot locked — preserved during regeneration.'
                  )
                }
                className="btn-secondary text-xs"
              >
                {selectedSlot.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                {selectedSlot.locked ? 'Unlock' : 'Lock slot'}
              </button>
              <button
                type="button"
                onClick={() => openEditSlot(selectedSlot)}
                className="btn-secondary text-xs"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Move / Resize
              </button>
              {selectedSlot.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() =>
                    handleSlotAction(
                      selectedSlot,
                      { status: 'completed', logSession: true },
                      'Marked complete and logged study session.'
                    )
                  }
                  className="btn-primary text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Complete &amp; Log
                </button>
              )}
              {selectedSlot.status !== 'missed' && selectedSlot.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() =>
                    handleSlotAction(
                      selectedSlot,
                      { status: 'missed' },
                      'Marked missed — click Reschedule Missed to re-allocate.'
                    )
                  }
                  className="btn-secondary text-xs text-red-600 dark:text-red-400"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Mark Missed
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Manual edit slot modal */}
      <Modal
        open={Boolean(editSlotForm)}
        onClose={() => setEditSlotForm(null)}
        title="Move or Resize Study Block"
        description="Overlaps with other blocks on the same day are rejected automatically."
        maxWidth="max-w-md"
      >
        {editSlotForm && (
          <form onSubmit={saveEditSlot} className="space-y-4">
            <div>
              <label htmlFor="slot-date" className="label">
                Date
              </label>
              <select
                id="slot-date"
                value={editSlotForm.date}
                onChange={(e) => setEditSlotForm((f) => ({ ...f, date: e.target.value }))}
                className="input-field"
              >
                {dayKeys.map((k) => (
                  <option key={k} value={k}>
                    {k} ({formatDayHeader(k).weekday})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="slot-start" className="label">
                  Start time
                </label>
                <input
                  id="slot-start"
                  type="time"
                  value={editSlotForm.startTime}
                  onChange={(e) => setEditSlotForm((f) => ({ ...f, startTime: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="slot-end" className="label">
                  End time
                </label>
                <input
                  id="slot-end"
                  type="time"
                  value={editSlotForm.endTime}
                  onChange={(e) => setEditSlotForm((f) => ({ ...f, endTime: e.target.value }))}
                  className="input-field"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={editSlotForm.locked}
                onChange={(e) => setEditSlotForm((f) => ({ ...f, locked: e.target.checked }))}
              />
              Lock this slot so regeneration keeps my manual time
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditSlotForm(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={slotSaving} className="btn-primary">
                {slotSaving ? 'Saving...' : 'Save Block'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
