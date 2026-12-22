import { Link, Outlet } from 'react-router-dom';
import { CalendarClock, CheckCircle2, LineChart, ShieldCheck, Moon, Sun } from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const HIGHLIGHTS = [
  {
    icon: CalendarClock,
    title: 'Rule-based smart scheduler',
    text: 'Ranks tasks with a Binary Max-Heap using exam dates, difficulty, remaining syllabus, and missed counts.',
  },
  {
    icon: CheckCircle2,
    title: 'Subject & backlog control',
    text: 'Break subjects into modules and topics while filtering overdue, high-priority, and upcoming backlogs.',
  },
  {
    icon: LineChart,
    title: 'Real academic analytics',
    text: 'Track daily trends, planned vs actual hours, backlog reduction, heatmaps, and export CSV reports.',
  },
  {
    icon: ShieldCheck,
    title: 'Private student workspace',
    text: 'HTTP-only JWT sessions, bcrypt hashing, CSRF protection, and strict per-user data isolation.',
  },
];

export default function AuthLayout() {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 lg:grid lg:grid-cols-12">
      {/* Left context panel */}
      <div className="hidden flex-col justify-between border-r border-slate-200/80 bg-white p-10 dark:border-slate-800 dark:bg-slate-950 lg:col-span-5 lg:flex">
        <Link to="/">
          <BrandLogo />
        </Link>

        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Academic productivity built for engineering coursework
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Replace messy to-do lists with a schedule that respects your exams.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              StudySync turns pending lectures, syllabus chapters, assignments, and exams into
              realistic daily study blocks with transparent priority scoring.
            </p>
          </div>

          <div className="grid gap-3.5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/70 dark:text-brand-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {item.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-slate-400 dark:text-slate-500">
          StudySync · Full Stack MERN Academic &amp; Backlog Management System
        </p>
      </div>

      {/* Right form column */}
      <div className="flex min-h-screen flex-col p-6 sm:p-10 lg:col-span-7">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden">
            <BrandLogo />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              aria-label="Toggle color theme"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
