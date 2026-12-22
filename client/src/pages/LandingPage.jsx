import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  FileText,
  ListTodo,
  Moon,
  Sun,
  Timer,
} from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    icon: CalendarClock,
    title: 'Smart Study Scheduler',
    description:
      'Original rule-based scheduler powered by a Binary Max-Heap, weighted priority formula, chunk splitting, lock preservation, and overload warnings.',
  },
  {
    icon: BookOpen,
    title: 'Subjects & Syllabus Tracking',
    description:
      'Organize subjects by difficulty, credits, target dates, modules, and topic checklists with live completion percentages.',
  },
  {
    icon: ListTodo,
    title: 'Backlog Management',
    description:
      'Track pending lectures, chapters, assignments, revisions, and practical work with overdue and high-priority filters.',
  },
  {
    icon: Timer,
    title: 'Persistent Pomodoro Timer',
    description:
      'Focus and break presets, custom durations, refresh recovery, optional chime, and idempotent MongoDB session logging.',
  },
  {
    icon: CalendarDays,
    title: 'Assignments & Exam Calendar',
    description:
      'Manage submission deadlines, exam countdowns, monthly calendar events, and in-app deadline reminders.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & CSV Export',
    description:
      'MongoDB aggregation charts for study trends, subject distribution, planned vs actual hours, backlog burndown, and heatmaps.',
  },
  {
    icon: FileText,
    title: 'Safe Markdown Notes',
    description:
      'Pin important study notes, organize by subject and tags, and preview Markdown safely with HTML sanitization.',
  },
];

export default function LandingPage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-300">
            Smart Academic &amp; Backlog Management System
          </span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Plan Smarter. Study Better.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            One workspace for college students to manage subjects, clear academic backlogs, track
            assignments and exam countdowns, run Pomodoro focus sessions, and build realistic
            weekly study plans from actual deadlines.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary px-5 py-2.5">
              {isAuthenticated ? 'Go to Dashboard' : 'Create free account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!isAuthenticated && (
              <Link to="/login" className="btn-secondary px-5 py-2.5">
                Sign in to workspace
              </Link>
            )}
          </div>
        </div>

        {/* Clean feature grid */}
        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="card p-5 transition hover:border-brand-300 dark:hover:border-brand-700">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/70 dark:text-brand-300">
                  <Icon className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {feature.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* Transparent algorithm note */}
        <section className="card mt-12 p-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-tealaccent-600 dark:text-teal-400">
                Algorithmic Scheduling
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                No opaque black boxes
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 md:col-span-2">
              Every scheduled slot shows its exact weighted priority score breakdown across
              deadline urgency, exam proximity, user priority, subject difficulty, remaining
              syllabus, and missed task count. Built with a deterministic Binary Max-Heap and
              greedy interval allocation — no paid AI APIs required.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        StudySync — Built with MongoDB, Express.js, React, and Node.js.
      </footer>
    </div>
  );
}
