import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  CheckCircle2,
  Circle,
  Clock,
  ListTodo,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { subjectApi, taskApi } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Badge, { PriorityBadge, StatusBadge } from '../components/ui/Badge.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import {
  PRIORITY_OPTIONS,
  TASK_TYPE_OPTIONS,
  extractApiError,
  formatDateInput,
  formatDateShort,
  formatMinutes,
} from '../utils/formatters.js';

const FILTER_TABS = [
  { key: 'active', label: 'Active' },
  { key: 'high-priority', label: 'High Priority' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'all', label: 'All' },
];

export default function BacklogsPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    highPriority: 0,
    remainingMinutes: 0,
  });
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('active');
  const [typeFilter, setTypeFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('dueDate');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: '',
      description: '',
      subjectId: '',
      type: 'lecture',
      priority: 'medium',
      estimatedMinutes: 60,
      dueDate: formatDateInput(new Date(Date.now() + 2 * 86400000)),
      status: 'pending',
    },
  });

  useEffect(() => {
    subjectApi
      .list()
      .then(setSubjects)
      .catch(() => {});
  }, []);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await taskApi.list({
        filter,
        type: typeFilter,
        subjectId: subjectFilter,
        search: search.trim() || undefined,
        sort,
      });
      setTasks(res.tasks);
      setSummary(res.summary);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load backlog items.'));
    } finally {
      setLoading(false);
    }
  }, [filter, typeFilter, subjectFilter, search, sort, toast]);

  useEffect(() => {
    const id = window.setTimeout(loadTasks, 160);
    return () => window.clearTimeout(id);
  }, [loadTasks]);

  const openCreate = () => {
    setEditing(null);
    reset({
      title: '',
      description: '',
      subjectId: '',
      type: 'lecture',
      priority: 'medium',
      estimatedMinutes: 60,
      dueDate: formatDateInput(new Date(Date.now() + 2 * 86400000)),
      status: 'pending',
    });
    setModalOpen(true);
  };

  const openEdit = (task) => {
    setEditing(task);
    reset({
      title: task.title,
      description: task.description || '',
      subjectId: task.subjectId?._id || '',
      type: task.type,
      priority: task.priority,
      estimatedMinutes: task.estimatedMinutes,
      dueDate: formatDateInput(task.dueDate),
      status: task.status,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      const payload = {
        ...values,
        subjectId: values.subjectId || null,
        estimatedMinutes: Number(values.estimatedMinutes),
      };
      if (editing) {
        await taskApi.update(editing._id, payload);
        toast.success('Backlog item updated.');
      } else {
        await taskApi.create(payload);
        toast.success('Backlog item added.');
      }
      setModalOpen(false);
      loadTasks();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const toggleComplete = async (task) => {
    try {
      await taskApi.update(task._id, {
        status: task.status === 'completed' ? 'pending' : 'completed',
      });
      loadTasks();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const markMissed = async (task) => {
    try {
      await taskApi.markMissed(task._id);
      toast.info('Marked missed — Smart Scheduler will prioritize it higher.');
      loadTasks();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await taskApi.remove(deleting._id);
      toast.success('Backlog item deleted.');
      setDeleting(null);
      loadTasks();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Backlog Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track pending lectures, chapters, assignments, revision, and practical work.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Backlog Item
        </button>
      </div>

      {/* Summary metrics */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Remaining Workload
          </p>
          <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
            {formatMinutes(summary.remainingMinutes)}
          </p>
        </div>
        <div className="card p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Overdue Backlogs
          </p>
          <p className="mt-1 text-xl font-semibold text-red-600 dark:text-red-400">
            {summary.overdue}
          </p>
        </div>
        <div className="card p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            High / Critical
          </p>
          <p className="mt-1 text-xl font-semibold text-amber-600 dark:text-amber-400">
            {summary.highPriority}
          </p>
        </div>
        <div className="card p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Cleared Tasks
          </p>
          <p className="mt-1 text-xl font-semibold text-emerald-600 dark:text-emerald-400">
            {summary.completed}/{summary.total}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              filter === tab.key
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & secondary filters */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search backlog tasks..."
            className="input-field pl-9"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input-field">
          <option value="all">All categories</option>
          {TASK_TYPE_OPTIONS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="input-field">
          <option value="all">All subjects</option>
          {subjects.map((s) => (
            <option key={s._id} value={s._id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
          <option value="dueDate">Sort: Due date</option>
          <option value="priority">Sort: Priority</option>
          <option value="duration">Sort: Longest duration</option>
          <option value="newest">Sort: Recently added</option>
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-4">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="mt-2 h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="No matching backlog items"
          description="Add pending lectures, incomplete chapters, or revisions so the Smart Scheduler can plan them."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Backlog Item
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {tasks.map((task) => {
            const isOverdue =
              task.status !== 'completed' && new Date(task.dueDate) < todayMidnight;
            return (
              <div
                key={task._id}
                className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center ${
                  isOverdue ? 'border-red-200 dark:border-red-900/50' : ''
                }`}
              >
                <div className="flex flex-1 items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleComplete(task)}
                    className="mt-0.5 shrink-0 text-slate-400 transition hover:text-emerald-600"
                    aria-label={`Toggle completion for ${task.title}`}
                  >
                    {task.status === 'completed' ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-semibold ${
                          task.status === 'completed'
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </h3>
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                      {isOverdue && (
                        <Badge variant="danger">
                          <AlertTriangle className="h-3 w-3" />
                          Overdue
                        </Badge>
                      )}
                      {task.missedCount > 0 && (
                        <Badge variant="warning">Missed ×{task.missedCount}</Badge>
                      )}
                    </div>
                    {task.description && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="capitalize">{task.type}</span>
                      {task.subjectId && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: task.subjectId.color }}
                          />
                          {task.subjectId.code}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatMinutes(task.estimatedMinutes)}
                      </span>
                      <span>Due {formatDateShort(task.dueDate)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 sm:justify-end">
                  {task.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => markMissed(task)}
                      title="Mark missed to boost priority score"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
                    >
                      <RotateCcw className="mr-1 inline h-3 w-3" />
                      Missed
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    aria-label={`Edit ${task.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(task)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    aria-label={`Delete ${task.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Backlog Item' : 'Add Backlog Item'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="task-title" className="label">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              placeholder="Watch Operating Systems Lecture 11"
              className="input-field"
              {...register('title', { required: 'Title is required', minLength: 2 })}
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div>
            <label htmlFor="task-desc" className="label">
              Notes (optional)
            </label>
            <textarea id="task-desc" rows={2} className="input-field" {...register('description')} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="task-subject" className="label">
                Subject
              </label>
              <select id="task-subject" className="input-field" {...register('subjectId')}>
                <option value="">General / Unlinked</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-type" className="label">
                Category
              </label>
              <select id="task-type" className="input-field" {...register('type')}>
                {TASK_TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="task-prio" className="label">
                Priority
              </label>
              <select id="task-prio" className="input-field" {...register('priority')}>
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-mins" className="label">
                Est. minutes
              </label>
              <input
                id="task-mins"
                type="number"
                min="15"
                max="1200"
                step="15"
                className="input-field"
                {...register('estimatedMinutes', { required: true, min: 15, max: 1200 })}
              />
            </div>
            <div>
              <label htmlFor="task-due" className="label">
                Due date
              </label>
              <input
                id="task-due"
                type="date"
                className="input-field"
                {...register('dueDate', { required: 'Due date is required' })}
              />
            </div>
          </div>

          {editing && (
            <div>
              <label htmlFor="task-status" className="label">
                Status
              </label>
              <select id="task-status" className="input-field" {...register('status')}>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete backlog item?"
        message={`Remove "${deleting?.title}" from your backlog list?`}
      />
    </div>
  );
}
