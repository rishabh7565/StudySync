import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  FolderPlus,
  Plus,
  Trash2,
  Clock,
  Calendar,
} from 'lucide-react';
import { subjectApi } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Badge from '../components/ui/Badge.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { PageSkeleton } from '../components/ui/Skeleton.jsx';
import {
  DIFFICULTY_LABELS,
  extractApiError,
  formatDateShort,
  formatMinutes,
} from '../utils/formatters.js';

export default function SubjectDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newModule, setNewModule] = useState('');
  const [topicForm, setTopicForm] = useState({ title: '', moduleName: 'General', estimatedMinutes: 45 });

  const loadSubject = useCallback(async () => {
    try {
      const data = await subjectApi.get(id);
      setPayload(data);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load subject details.'));
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadSubject();
  }, [loadSubject]);

  if (loading) return <PageSkeleton />;
  if (!payload) {
    return (
      <EmptyState
        title="Subject not found"
        description="It may have been deleted or belongs to another account."
        action={
          <Link to="/subjects" className="btn-primary">
            Back to Subjects
          </Link>
        }
      />
    );
  }

  const { subject, topics, exams, assignments } = payload;

  const moduleNames = Array.from(
    new Set([
      ...(subject.modules || []).map((m) => m.name),
      ...topics.map((t) => t.moduleName || 'General'),
    ])
  );
  if (!moduleNames.includes('General')) moduleNames.push('General');

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!newModule.trim()) return;
    try {
      await subjectApi.addModule(subject._id, newModule.trim());
      setTopicForm((prev) => ({ ...prev, moduleName: newModule.trim() }));
      setNewModule('');
      toast.success('Module added.');
      loadSubject();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleRemoveModule = async (mod) => {
    try {
      await subjectApi.removeModule(subject._id, mod._id);
      toast.success('Module removed.');
      loadSubject();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleAddTopic = async (e) => {
    e.preventDefault();
    if (topicForm.title.trim().length < 2) {
      toast.error('Topic title must be at least 2 characters.');
      return;
    }
    try {
      await subjectApi.addTopic(subject._id, {
        title: topicForm.title.trim(),
        moduleName: topicForm.moduleName || 'General',
        estimatedMinutes: Number(topicForm.estimatedMinutes) || 45,
      });
      setTopicForm((prev) => ({ ...prev, title: '' }));
      toast.success('Topic added.');
      loadSubject();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleToggleTopic = async (topic) => {
    try {
      await subjectApi.updateTopic(subject._id, topic._id, { completed: !topic.completed });
      loadSubject();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDeleteTopic = async (topicId) => {
    try {
      await subjectApi.removeTopic(subject._id, topicId);
      toast.success('Topic removed.');
      loadSubject();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-5">
      <Link
        to="/subjects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Subjects
      </Link>

      {/* Header card */}
      <div className="card p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: subject.color }} />
              <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                {subject.code}
              </span>
              <Badge variant={subject.difficulty >= 4 ? 'warning' : 'neutral'}>
                Difficulty {subject.difficulty}/5 · {DIFFICULTY_LABELS[subject.difficulty]}
              </Badge>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {subject.name}
            </h2>
            {subject.description && (
              <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
                {subject.description}
              </p>
            )}
          </div>
          <div className="flex flex-col items-start gap-1 text-xs text-slate-500 dark:text-slate-400 sm:items-end">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {formatMinutes(subject.totalStudyMinutes)} studied
            </span>
            {subject.targetDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Target: {formatDateShort(subject.targetDate)}
              </span>
            )}
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Syllabus progress: {subject.completedTopics} of {subject.totalTopics} topics completed
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {subject.completionPercentage}%
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${subject.completionPercentage}%`,
                backgroundColor: subject.color,
              }}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Modules & Topics */}
        <div className="space-y-4 lg:col-span-2">
          {/* Add topic form */}
          <form onSubmit={handleAddTopic} className="card space-y-3 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Add Syllabus Topic
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                placeholder="Topic title (e.g., Dijkstra Shortest Path)"
                value={topicForm.title}
                onChange={(e) => setTopicForm((p) => ({ ...p, title: e.target.value }))}
                className="input-field sm:col-span-6"
              />
              <select
                value={topicForm.moduleName}
                onChange={(e) => setTopicForm((p) => ({ ...p, moduleName: e.target.value }))}
                className="input-field sm:col-span-3"
              >
                {moduleNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <div className="flex gap-2 sm:col-span-3">
                <input
                  type="number"
                  min="5"
                  max="600"
                  value={topicForm.estimatedMinutes}
                  onChange={(e) => setTopicForm((p) => ({ ...p, estimatedMinutes: e.target.value }))}
                  className="input-field w-20"
                  title="Estimated minutes"
                />
                <button type="submit" className="btn-primary flex-1 px-3">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </form>

          {/* Topic groups */}
          {moduleNames.map((modName) => {
            const modTopics = topics.filter((t) => (t.moduleName || 'General') === modName);
            const modMeta = (subject.modules || []).find((m) => m.name === modName);
            if (modTopics.length === 0 && modName === 'General') return null;

            const doneCount = modTopics.filter((t) => t.completed).length;

            return (
              <section key={modName} className="card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {modName}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {doneCount}/{modTopics.length} completed
                    </p>
                  </div>
                  {modMeta && (
                    <button
                      type="button"
                      onClick={() => handleRemoveModule(modMeta)}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                      aria-label={`Remove module ${modName}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {modTopics.length === 0 ? (
                  <p className="py-2 text-xs text-slate-400">No topics added to this module yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {modTopics.map((topic) => (
                      <li key={topic._id} className="flex items-center gap-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleTopic(topic)}
                          className="shrink-0 text-slate-400 transition hover:text-brand-600"
                          aria-label={`Mark ${topic.title} as ${topic.completed ? 'incomplete' : 'complete'}`}
                        >
                          {topic.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <span
                          className={`flex-1 text-sm ${
                            topic.completed
                              ? 'text-slate-400 line-through dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {topic.title}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {topic.estimatedMinutes}m
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteTopic(topic._id)}
                          className="rounded p-1 text-slate-400 hover:text-red-600"
                          aria-label={`Delete ${topic.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>

        {/* Right column: Add Module + linked exams/assignments */}
        <div className="space-y-4">
          <form onSubmit={handleAddModule} className="card space-y-2.5 p-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Add Module / Chapter
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g., Dynamic Programming"
                value={newModule}
                onChange={(e) => setNewModule(e.target.value)}
                className="input-field"
              />
              <button type="submit" className="btn-secondary shrink-0 px-3" aria-label="Add module">
                <FolderPlus className="h-4 w-4" />
              </button>
            </div>
          </form>

          <div className="card p-4">
            <h3 className="mb-2.5 text-sm font-semibold text-slate-900 dark:text-white">
              Upcoming Exams ({exams.length})
            </h3>
            {exams.length === 0 ? (
              <p className="text-xs text-slate-400">No exams linked to this subject.</p>
            ) : (
              <ul className="space-y-2">
                {exams.map((exam) => (
                  <li key={exam._id} className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {exam.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatDateShort(exam.examDate)} · {exam.startTime}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-4">
            <h3 className="mb-2.5 text-sm font-semibold text-slate-900 dark:text-white">
              Assignments ({assignments.length})
            </h3>
            {assignments.length === 0 ? (
              <p className="text-xs text-slate-400">No assignments linked to this subject.</p>
            ) : (
              <ul className="space-y-2">
                {assignments.map((asg) => (
                  <li key={asg._id} className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {asg.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Due {formatDateShort(asg.dueDate)} · {asg.status}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
