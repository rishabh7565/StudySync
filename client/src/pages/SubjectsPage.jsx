import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowRight,
  Clock,
  Calendar,
} from 'lucide-react';
import { subjectApi } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Badge from '../components/ui/Badge.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import {
  DIFFICULTY_LABELS,
  SUBJECT_COLORS,
  extractApiError,
  formatDateInput,
  formatDateShort,
  formatMinutes,
} from '../utils/formatters.js';

export default function SubjectsPage() {
  const toast = useToast();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      code: '',
      description: '',
      difficulty: 3,
      credits: 4,
      color: SUBJECT_COLORS[0],
      targetDate: '',
    },
  });

  const selectedColor = watch('color');

  const fetchSubjects = useCallback(async () => {
    setLoading(true);
    try {
      const list = await subjectApi.list({
        search: search.trim() || undefined,
        difficulty: difficultyFilter !== 'all' ? difficultyFilter : undefined,
      });
      setSubjects(list);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load subjects.'));
    } finally {
      setLoading(false);
    }
  }, [search, difficultyFilter, toast]);

  useEffect(() => {
    const id = window.setTimeout(fetchSubjects, 180);
    return () => window.clearTimeout(id);
  }, [fetchSubjects]);

  const openCreateModal = () => {
    setEditing(null);
    reset({
      name: '',
      code: '',
      description: '',
      difficulty: 3,
      credits: 4,
      color: SUBJECT_COLORS[subjects.length % SUBJECT_COLORS.length],
      targetDate: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (subject) => {
    setEditing(subject);
    reset({
      name: subject.name,
      code: subject.code,
      description: subject.description || '',
      difficulty: subject.difficulty,
      credits: subject.credits ?? 4,
      color: subject.color || SUBJECT_COLORS[0],
      targetDate: formatDateInput(subject.targetDate),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      const payload = {
        ...values,
        difficulty: Number(values.difficulty),
        credits: Number(values.credits),
        targetDate: values.targetDate || null,
      };
      if (editing) {
        await subjectApi.update(editing._id, payload);
        toast.success('Subject updated.');
      } else {
        await subjectApi.create(payload);
        toast.success('Subject added.');
      }
      setModalOpen(false);
      fetchSubjects();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save subject.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await subjectApi.remove(deleting._id);
      toast.success(`Deleted ${deleting.name}.`);
      setDeleting(null);
      fetchSubjects();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete subject.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Subjects &amp; Syllabus
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize courses by difficulty, modules, and topic checklists.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Subject
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by subject name or code..."
            className="input-field pl-9"
          />
        </div>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="input-field sm:w-48"
          aria-label="Filter by difficulty"
        >
          <option value="all">All difficulties</option>
          {[1, 2, 3, 4, 5].map((d) => (
            <option key={d} value={String(d)}>
              {d}/5 — {DIFFICULTY_LABELS[d]}
            </option>
          ))}
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card space-y-3 p-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects found"
          description={
            search || difficultyFilter !== 'all'
              ? 'Try clearing your search or difficulty filter.'
              : 'Add your first course to start organizing modules, topics, and exam prep.'
          }
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add your first subject
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <article key={subject._id} className="card flex flex-col p-5 transition hover:border-slate-300 dark:hover:border-slate-700">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: subject.color }}
                  />
                  <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {subject.code}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(subject)}
                    className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    aria-label={`Edit ${subject.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(subject)}
                    className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    aria-label={`Delete ${subject.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <Link to={`/subjects/${subject._id}`} className="group mt-2.5 block">
                <h3 className="text-base font-semibold text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                  {subject.name}
                </h3>
              </Link>
              {subject.description && (
                <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {subject.description}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant={subject.difficulty >= 4 ? 'warning' : 'neutral'}>
                  Difficulty {subject.difficulty}/5
                </Badge>
                <Badge variant="brand">{subject.credits ?? 4} credits</Badge>
                {subject.pendingTasks > 0 && (
                  <Badge variant="teal">{subject.pendingTasks} open tasks</Badge>
                )}
              </div>

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {subject.completedTopics}/{subject.totalTopics} topics completed
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {subject.completionPercentage}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${subject.completionPercentage}%`,
                      backgroundColor: subject.color,
                    }}
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatMinutes(subject.totalStudyMinutes)}
                </span>
                {subject.targetDate && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateShort(subject.targetDate)}
                  </span>
                )}
                <Link
                  to={`/subjects/${subject._id}`}
                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  Syllabus <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Subject' : 'Add Subject'}
        description="Difficulty and target dates directly inform the Smart Scheduler."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="sub-name" className="label">
                Subject name
              </label>
              <input
                id="sub-name"
                type="text"
                placeholder="Data Structures & Algorithms"
                className="input-field"
                {...register('name', { required: 'Subject name is required', minLength: 2 })}
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
            </div>
            <div>
              <label htmlFor="sub-code" className="label">
                Code
              </label>
              <input
                id="sub-code"
                type="text"
                placeholder="CS201"
                className="input-field font-mono uppercase"
                {...register('code', { required: 'Required', minLength: 2 })}
              />
              {errors.code && <p className="mt-1 text-xs text-red-600">{errors.code.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="sub-desc" className="label">
              Description (optional)
            </label>
            <textarea
              id="sub-desc"
              rows={2}
              placeholder="Core chapters, lab focus, or exam notes..."
              className="input-field"
              {...register('description')}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sub-diff" className="label">
                Difficulty (1–5)
              </label>
              <select id="sub-diff" className="input-field" {...register('difficulty')}>
                {[1, 2, 3, 4, 5].map((d) => (
                  <option key={d} value={d}>
                    {d} — {DIFFICULTY_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sub-credits" className="label">
                Credits
              </label>
              <input
                id="sub-credits"
                type="number"
                min="0"
                max="12"
                step="0.5"
                className="input-field"
                {...register('credits')}
              />
            </div>
            <div>
              <label htmlFor="sub-target" className="label">
                Target date
              </label>
              <input id="sub-target" type="date" className="input-field" {...register('targetDate')} />
            </div>
          </div>

          <div>
            <span className="label">Accent color</span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setValue('color', hex)}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    selectedColor === hex
                      ? 'scale-110 border-slate-900 dark:border-white'
                      : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Subject'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title={`Delete ${deleting?.name}?`}
        message="All syllabus topics inside this subject will be removed. Linked tasks, notes, exams, and sessions will remain safely detached under General."
      />
    </div>
  );
}
