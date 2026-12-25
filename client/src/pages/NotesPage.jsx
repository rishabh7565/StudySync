import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { FileText, Pin, Plus, Search, Trash2, Save, Eye, Edit3 } from 'lucide-react';
import { noteApi, subjectApi } from '../services/index.js';
import { useToast } from '../context/ToastContext.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { extractApiError, formatRelativeTime } from '../utils/formatters.js';

export default function NotesPage() {
  const toast = useToast();
  const [notes, setNotes] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');

  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState('split'); // edit | preview | split
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const [draft, setDraft] = useState({
    title: '',
    subjectId: '',
    tagsInput: '',
    pinned: false,
    content: '',
  });

  useEffect(() => {
    subjectApi
      .list()
      .then(setSubjects)
      .catch(() => {});
  }, []);

  const requestId = useRef(0);
  const loadNotes = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const data = await noteApi.list({
        search: search.trim() || undefined,
        subjectId: subjectFilter,
        tag: tagFilter,
      });
      if (id !== requestId.current) return;
      setNotes(data.notes);
      setAvailableTags(data.availableTags || []);
    } catch (err) {
      if (id === requestId.current) toast.error(extractApiError(err, 'Failed to load notes.'));
    }
  }, [search, subjectFilter, tagFilter, toast]);

  useEffect(() => {
    const id = window.setTimeout(loadNotes, 150);
    return () => {
      requestId.current += 1;
      window.clearTimeout(id);
    };
  }, [loadNotes]);

  const selectNote = (note) => {
    setSelectedId(note._id);
    setDraft({
      title: note.title,
      subjectId: note.subjectId?._id || '',
      tagsInput: (note.tags || []).join(', '),
      pinned: Boolean(note.pinned),
      content: note.content || '',
    });
  };

  const startNewNote = () => {
    setSelectedId('new');
    setDraft({
      title: '',
      subjectId: subjectFilter !== 'all' ? subjectFilter : '',
      tagsInput: '',
      pinned: false,
      content:
        '# Lecture Notes\n\nWrite Markdown notes here — tables, lists, and code blocks render safely.\n',
    });
  };

  const handleSave = async () => {
    if (!draft.title.trim()) {
      toast.error('Please enter a note title.');
      return;
    }
    setSaving(true);
    try {
      const tags = draft.tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const uniqueTags = [...new Set(tags)];
      if (uniqueTags.length > 12 || uniqueTags.some((tag) => tag.length > 32)) {
        toast.error('Use up to 12 tags of 32 characters each.');
        return;
      }

      const payload = {
        title: draft.title.trim(),
        subjectId: draft.subjectId || null,
        tags: uniqueTags,
        pinned: draft.pinned,
        content: draft.content,
      };

      if (selectedId && selectedId !== 'new') {
        const updated = await noteApi.update(selectedId, payload);
        toast.success('Note saved.');
        selectNote(updated);
      } else {
        const created = await noteApi.create(payload);
        toast.success('Note created.');
        selectNote(created);
      }
      loadNotes();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const togglePin = async (note) => {
    try {
      const updated = await noteApi.update(note._id, { pinned: !note.pinned });
      if (selectedId === note._id) {
        setDraft((d) => ({ ...d, pinned: updated.pinned }));
      }
      loadNotes();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await noteApi.remove(deleting._id);
      toast.success('Note deleted.');
      if (selectedId === deleting._id) setSelectedId(null);
      setDeleting(null);
      loadNotes();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Markdown Study Notes
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize notes by subject and tags with sanitized Markdown preview.
          </p>
        </div>
        <button type="button" onClick={startNewNote} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Note
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Sidebar list */}
        <aside className="card flex flex-col p-3.5 lg:col-span-4">
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Search notes"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="input-field pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Filter notes by subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="input-field py-1.5 text-xs"
              >
                <option value="all">All subjects</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter notes by tag"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="input-field py-1.5 text-xs"
              >
                <option value="all">All tags</option>
                {availableTags.map((t) => (
                  <option key={t.tag} value={t.tag}>
                    #{t.tag} ({t.count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 max-h-[520px] flex-1 space-y-1.5 overflow-y-auto">
            {notes.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">No notes found.</p>
            ) : (
              notes.map((note) => (
                <div
                  key={note._id}
                  onClick={() => selectNote(note)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectNote(note);
                    }
                  }}
                  className={`cursor-pointer rounded-lg border p-3 transition ${
                    selectedId === note._id
                      ? 'border-brand-300 bg-brand-50/50 dark:border-brand-700 dark:bg-brand-950/30'
                      : 'border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-800 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {note.title}
                    </h3>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePin(note);
                        }}
                        className={`rounded p-1 ${
                          note.pinned
                            ? 'text-brand-600 dark:text-brand-400'
                            : 'text-slate-400 hover:text-slate-600'
                        }`}
                        aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleting(note);
                        }}
                        className="rounded p-1 text-slate-400 hover:text-red-600"
                        aria-label={`Delete ${note.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {note.content?.replace(/[#*`>|-]/g, ' ').trim() || 'Empty note'}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                    {note.subjectId && (
                      <span className="font-mono font-medium text-slate-600 dark:text-slate-300">
                        {note.subjectId.code}
                      </span>
                    )}
                    <span>{formatRelativeTime(note.updatedAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Editor & Preview pane */}
        <section className="card flex min-h-[540px] flex-col p-4 lg:col-span-8">
          {!selectedId ? (
            <div className="flex flex-1 items-center justify-center">
              <EmptyState
                icon={FileText}
                title="Select a note or create a new one"
                description="Use Markdown headings, tables, lists, and code blocks with safe HTML sanitization."
                action={
                  <button type="button" onClick={startNewNote} className="btn-primary">
                    <Plus className="h-4 w-4" />
                    Create Note
                  </button>
                }
              />
            </div>
          ) : (
            <div className="flex flex-1 flex-col space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  aria-label="Note title"
                  maxLength={160}
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  placeholder="Note title..."
                  className="input-field flex-1 text-base font-semibold"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, pinned: !d.pinned }))}
                    className={`btn-secondary px-2.5 py-2 text-xs ${
                      draft.pinned ? 'border-brand-400 text-brand-600 dark:text-brand-400' : ''
                    }`}
                    aria-pressed={draft.pinned}
                    aria-label="Pin important note"
                    title="Pin important note"
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-primary px-3 py-2 text-xs"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {draft.content.length.toLocaleString('en-IN')} / 50,000 characters
              </p>
              <div className="grid gap-2.5 sm:grid-cols-12">
                <select
                  aria-label="Note subject"
                  value={draft.subjectId}
                  onChange={(e) => setDraft((d) => ({ ...d, subjectId: e.target.value }))}
                  className="input-field py-1.5 text-xs sm:col-span-4"
                >
                  <option value="">General Note</option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  aria-label="Note tags"
                  value={draft.tagsInput}
                  onChange={(e) => setDraft((d) => ({ ...d, tagsInput: e.target.value }))}
                  placeholder="Tags comma-separated (e.g., midsem, graphs)"
                  className="input-field py-1.5 text-xs sm:col-span-5"
                />
                <div className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700 sm:col-span-3">
                  {[
                    ['edit', Edit3, 'Edit'],
                    ['split', FileText, 'Split'],
                    ['preview', Eye, 'Preview'],
                  ].map(([k, Icon, label]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={mode === k}
                      aria-label={label}
                      onClick={() => setMode(k)}
                      className={`flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium transition ${
                        mode === k
                          ? 'bg-brand-600 text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span className="hidden xl:inline">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`grid flex-1 gap-3 ${
                  mode === 'split' ? 'md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {mode !== 'preview' && (
                  <textarea
                    aria-label="Markdown content"
                    maxLength={50000}
                    value={draft.content}
                    onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))}
                    placeholder="Write Markdown notes here..."
                    className="input-field min-h-[380px] flex-1 resize-none font-mono text-xs leading-relaxed"
                  />
                )}
                {mode !== 'edit' && (
                  <div className="markdown-body min-h-[380px] overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                      {draft.content || '*Nothing to preview yet.*'}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete note?"
        message={`Permanently remove "${deleting?.title}"?`}
      />
    </div>
  );
}
