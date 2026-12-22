import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  MapPin,
  AlertTriangle,
} from 'lucide-react';
import { assignmentApi, examApi, subjectApi } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Badge, { PriorityBadge, StatusBadge } from '../components/ui/Badge.jsx';
import {
  PRIORITY_OPTIONS,
  extractApiError,
  formatDateInput,
  formatDateShort,
  getDaysRemainingLabel,
} from '../utils/formatters.js';

const EXAM_TYPES = ['midsem', 'endsem', 'quiz', 'lab', 'viva', 'other'];

export default function TrackerPage() {
  const toast = useToast();
  const [tab, setTab] = useState('assignments');
  const [assignments, setAssignments] = useState([]);
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [asgModal, setAsgModal] = useState(false);
  const [editingAsg, setEditingAsg] = useState(null);
  const [asgForm, setAsgForm] = useState({
    title: '',
    subjectId: '',
    dueDate: formatDateInput(new Date(Date.now() + 3 * 86400000)),
    priority: 'medium',
    status: 'pending',
    weightage: '',
    description: '',
  });

  const [examModal, setExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [examForm, setExamForm] = useState({
    title: '',
    subjectId: '',
    examType: 'midsem',
    examDate: formatDateInput(new Date(Date.now() + 10 * 86400000)),
    startTime: '09:30',
    durationMinutes: 120,
    venue: '',
    syllabusNotes: '',
  });

  const [confirmDelete, setConfirmDelete] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [asgData, examData, subData] = await Promise.all([
        assignmentApi.list(),
        examApi.list(),
        subjectApi.list(),
      ]);
      setAssignments(asgData);
      setExams(examData);
      setSubjects(subData);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load tracker data.'));
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Assignment handlers
  const openAsgModal = (item = null) => {
    setEditingAsg(item);
    setAsgForm(
      item
        ? {
            title: item.title,
            subjectId: item.subjectId?._id || '',
            dueDate: formatDateInput(item.dueDate),
            priority: item.priority,
            status: item.status,
            weightage: item.weightage ?? '',
            description: item.description || '',
          }
        : {
            title: '',
            subjectId: '',
            dueDate: formatDateInput(new Date(Date.now() + 3 * 86400000)),
            priority: 'medium',
            status: 'pending',
            weightage: '',
            description: '',
          }
    );
    setAsgModal(true);
  };

  const saveAssignment = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...asgForm,
        subjectId: asgForm.subjectId || null,
        weightage: asgForm.weightage === '' ? null : Number(asgForm.weightage),
      };
      if (editingAsg) {
        await assignmentApi.update(editingAsg._id, payload);
        toast.success('Assignment updated.');
      } else {
        await assignmentApi.create(payload);
        toast.success('Assignment added.');
      }
      setAsgModal(false);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const toggleSubmitted = async (item) => {
    try {
      await assignmentApi.update(item._id, {
        status: item.status === 'submitted' ? 'pending' : 'submitted',
      });
      loadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // Exam handlers
  const openExamModal = (item = null) => {
    setEditingExam(item);
    setExamForm(
      item
        ? {
            title: item.title,
            subjectId: item.subjectId?._id || '',
            examType: item.examType,
            examDate: formatDateInput(item.examDate),
            startTime: item.startTime || '09:30',
            durationMinutes: item.durationMinutes || 120,
            venue: item.venue || '',
            syllabusNotes: item.syllabusNotes || '',
          }
        : {
            title: '',
            subjectId: '',
            examType: 'midsem',
            examDate: formatDateInput(new Date(Date.now() + 10 * 86400000)),
            startTime: '09:30',
            durationMinutes: 120,
            venue: '',
            syllabusNotes: '',
          }
    );
    setExamModal(true);
  };

  const saveExam = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...examForm,
        subjectId: examForm.subjectId || null,
        durationMinutes: Number(examForm.durationMinutes) || 120,
      };
      if (editingExam) {
        await examApi.update(editingExam._id, payload);
        toast.success('Exam updated.');
      } else {
        await examApi.create(payload);
        toast.success('Exam scheduled.');
      }
      setExamModal(false);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.kind === 'assignment') {
        await assignmentApi.remove(confirmDelete.id);
      } else {
        await examApi.remove(confirmDelete.id);
      }
      toast.success('Deleted.');
      setConfirmDelete(null);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // Calendar grid generation
  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells = [];
  for (let i = 0; i < firstDayOfMonth; i += 1) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) calendarCells.push(d);

  const getEventsForDay = (day) => {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const matchedAsgs = assignments
      .filter((a) => String(a.dueDate).slice(0, 10) === key)
      .map((a) => ({ id: a._id, title: a.title, kind: 'assignment', color: '#4F46E5' }));
    const matchedExams = exams
      .filter((e) => String(e.examDate).slice(0, 10) === key)
      .map((e) => ({ id: e._id, title: e.title, kind: 'exam', color: '#EF4444' }));
    return [...matchedExams, ...matchedAsgs];
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Assignments &amp; Exam Tracker
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exams automatically raise scheduling urgency inside the Smart Scheduler.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => openAsgModal()} className="btn-secondary">
            <Plus className="h-4 w-4" />
            Add Assignment
          </button>
          <button type="button" onClick={() => openExamModal()} className="btn-primary">
            <Plus className="h-4 w-4" />
            Add Exam
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        {[
          { key: 'assignments', label: `Assignments (${assignments.length})` },
          { key: 'exams', label: `Exams (${exams.length})` },
          { key: 'calendar', label: 'Calendar View' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              tab === item.key
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'assignments' && (
        assignments.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No assignments added"
            description="Track lab sheets, problem sets, and project submission deadlines."
            action={
              <button type="button" onClick={() => openAsgModal()} className="btn-primary">
                Add Assignment
              </button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {assignments.map((asg) => (
              <div
                key={asg._id}
                className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center ${
                  asg.isOverdue ? 'border-red-200 dark:border-red-900/50' : ''
                }`}
              >
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm font-semibold ${
                        asg.status === 'submitted'
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {asg.title}
                    </h3>
                    <PriorityBadge priority={asg.priority} />
                    <StatusBadge status={asg.status} />
                    {asg.isOverdue && (
                      <Badge variant="danger">
                        <AlertTriangle className="h-3 w-3" />
                        Overdue
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {asg.subjectId?.name || 'General'} · Due {formatDateShort(asg.dueDate)}
                    {asg.weightage ? ` · ${asg.weightage}% weightage` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSubmitted(asg)}
                    className="btn-secondary px-2.5 py-1.5 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {asg.status === 'submitted' ? 'Reopen' : 'Mark Submitted'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openAsgModal(asg)}
                    className="rounded p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    aria-label="Edit assignment"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ kind: 'assignment', id: asg._id, title: asg.title })}
                    className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Delete assignment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'exams' && (
        exams.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No examinations scheduled"
            description="Add midsems, endsems, quizzes, or practical vivas for live countdowns."
            action={
              <button type="button" onClick={() => openExamModal()} className="btn-primary">
                Add Exam
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {exams.map((exam) => (
              <article key={exam._id} className="card p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant={exam.daysRemaining < 0 ? 'neutral' : exam.daysRemaining <= 5 ? 'danger' : 'brand'}>
                    {getDaysRemainingLabel(exam.daysRemaining)}
                  </Badge>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openExamModal(exam)}
                      className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Edit exam"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ kind: 'exam', id: exam._id, title: exam.title })}
                      className="rounded p-1 text-slate-400 hover:text-red-600"
                      aria-label="Delete exam"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                  {exam.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {exam.subjectId?.name || 'General'} ·{' '}
                  <span className="capitalize">{exam.examType}</span>
                </p>
                <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <p className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {formatDateShort(exam.examDate)} at {exam.startTime} ({exam.durationMinutes}m)
                  </p>
                  {exam.venue && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {exam.venue}
                    </p>
                  )}
                </div>
                {exam.syllabusNotes && (
                  <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                    {exam.syllabusNotes}
                  </p>
                )}
              </article>
            ))}
          </div>
        )
      )}

      {tab === 'calendar' && (
        <section className="card p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h3>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setMonthCursor(new Date(year, month - 1, 1))}
                className="btn-secondary p-1.5"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMonthCursor(new Date(year, month + 1, 1))}
                className="btn-secondary p-1.5"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="pb-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, idx) => {
              if (!day) return <div key={`empty_${idx}`} className="min-h-[78px]" />;
              const events = getEventsForDay(day);
              const isToday =
                day === new Date().getDate() &&
                month === new Date().getMonth() &&
                year === new Date().getFullYear();

              return (
                <div
                  key={day}
                  className={`min-h-[78px] rounded-lg border p-1.5 ${
                    isToday
                      ? 'border-brand-400 bg-brand-50/40 dark:border-brand-600 dark:bg-brand-950/30'
                      : 'border-slate-100 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/40'
                  }`}
                >
                  <p className="font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300">
                    {day}
                  </p>
                  <div className="mt-1 space-y-1">
                    {events.map((ev) => (
                      <div
                        key={`${ev.kind}_${ev.id}`}
                        className={`truncate rounded px-1 py-0.5 text-[10px] font-medium ${
                          ev.kind === 'exam'
                            ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                            : 'bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                        }`}
                        title={ev.title}
                      >
                        {ev.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Assignment modal */}
      <Modal
        open={asgModal}
        onClose={() => setAsgModal(false)}
        title={editingAsg ? 'Edit Assignment' : 'Add Assignment'}
      >
        <form onSubmit={saveAssignment} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input
              type="text"
              required
              value={asgForm.title}
              onChange={(e) => setAsgForm((f) => ({ ...f, title: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Subject</label>
              <select
                value={asgForm.subjectId}
                onChange={(e) => setAsgForm((f) => ({ ...f, subjectId: e.target.value }))}
                className="input-field"
              >
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Due date</label>
              <input
                type="date"
                required
                value={asgForm.dueDate}
                onChange={(e) => setAsgForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Priority</label>
              <select
                value={asgForm.priority}
                onChange={(e) => setAsgForm((f) => ({ ...f, priority: e.target.value }))}
                className="input-field"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select
                value={asgForm.status}
                onChange={(e) => setAsgForm((f) => ({ ...f, status: e.target.value }))}
                className="input-field"
              >
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="submitted">Submitted</option>
              </select>
            </div>
            <div>
              <label className="label">Weightage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={asgForm.weightage}
                onChange={(e) => setAsgForm((f) => ({ ...f, weightage: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <textarea
              rows={2}
              value={asgForm.description}
              onChange={(e) => setAsgForm((f) => ({ ...f, description: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAsgModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Assignment
            </button>
          </div>
        </form>
      </Modal>

      {/* Exam modal */}
      <Modal
        open={examModal}
        onClose={() => setExamModal(false)}
        title={editingExam ? 'Edit Exam' : 'Schedule Exam'}
      >
        <form onSubmit={saveExam} className="space-y-4">
          <div>
            <label className="label">Exam title</label>
            <input
              type="text"
              required
              value={examForm.title}
              onChange={(e) => setExamForm((f) => ({ ...f, title: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Subject</label>
              <select
                value={examForm.subjectId}
                onChange={(e) => setExamForm((f) => ({ ...f, subjectId: e.target.value }))}
                className="input-field"
              >
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Type</label>
              <select
                value={examForm.examType}
                onChange={(e) => setExamForm((f) => ({ ...f, examType: e.target.value }))}
                className="input-field capitalize"
              >
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                required
                value={examForm.examDate}
                onChange={(e) => setExamForm((f) => ({ ...f, examDate: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Start time</label>
              <input
                type="time"
                value={examForm.startTime}
                onChange={(e) => setExamForm((f) => ({ ...f, startTime: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Duration (min)</label>
              <input
                type="number"
                min="15"
                max="480"
                value={examForm.durationMinutes}
                onChange={(e) => setExamForm((f) => ({ ...f, durationMinutes: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label">Venue (optional)</label>
            <input
              type="text"
              value={examForm.venue}
              onChange={(e) => setExamForm((f) => ({ ...f, venue: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="label">Syllabus notes (optional)</label>
            <textarea
              rows={2}
              value={examForm.syllabusNotes}
              onChange={(e) => setExamForm((f) => ({ ...f, syllabusNotes: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExamModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Exam
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={executeDelete}
        title={`Delete ${confirmDelete?.kind}?`}
        message={`Remove "${confirmDelete?.title}" permanently?`}
      />
    </div>
  );
}
