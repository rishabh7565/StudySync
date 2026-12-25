import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  ListTodo,
  CalendarClock,
  Timer,
  CalendarDays,
  BarChart3,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Bell,
} from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useTimer } from '../context/TimerContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { dashboardApi } from '../services/index.js';
import { getDaysRemainingLabel } from '../utils/formatters.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/subjects', label: 'Subjects', icon: BookOpen },
  { to: '/backlogs', label: 'Backlogs', icon: ListTodo },
  { to: '/scheduler', label: 'Smart Scheduler', icon: CalendarClock },
  { to: '/timer', label: 'Pomodoro Timer', icon: Timer },
  { to: '/tracker', label: 'Exams & Tasks', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/notes', label: 'Notes', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const isDemo = import.meta.env.MODE === 'demo';

export default function AppLayout() {
  const { user, preferences, logout, updatePreferences } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { isRunning, remainingSeconds, mode } = useTimer();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuTrigger = useRef(null);
  const bellTrigger = useRef(null);
  const [bellOpen, setBellOpen] = useState(false);
  const remindersEnabled = preferences?.notifications?.deadlines !== false;
  const [deadlines, setDeadlines] = useState([]);

  useEffect(() => {
    setMobileOpen(false);
    setBellOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!remindersEnabled) {
      setDeadlines([]);
      return undefined;
    }
    let active = true;
    dashboardApi
      .getSummary()
      .then((data) => {
        if (active) setDeadlines(data.upcomingDeadlines || []);
      })
      .catch(() => {
        if (active) setDeadlines([]);
      });
    return () => {
      active = false;
    };
  }, [location.pathname, remindersEnabled]);

  useEffect(() => {
    if (!mobileOpen && !bellOpen) return undefined;
    const dismiss = (event) => {
      if (event.key !== 'Escape') return;
      if (mobileOpen) {
        setMobileOpen(false);
        menuTrigger.current?.focus();
      } else {
        setBellOpen(false);
        bellTrigger.current?.focus();
      }
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [mobileOpen, bellOpen]);

  const urgentDeadlines = deadlines.filter((d) => d.daysRemaining <= 7);

  const handleToggleTheme = async () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    try {
      await updatePreferences({ theme: next });
    } catch {
      // Theme still switched locally
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info('Logged out successfully.');
    navigate('/login');
  };

  const formatTimerMini = (secs) => {
    const m = Math.floor(secs / 60);
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const currentTitle =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to))?.label || 'StudySync';

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-4 dark:border-slate-800">
        <Link to="/dashboard" className="min-w-0">
          <BrandLogo compact={!isMobile && collapsed} />
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              aria-label={item.label}
              title={!isMobile && collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                } ${!isMobile && collapsed ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {(isMobile || !collapsed) && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-200/80 p-3 dark:border-slate-800">
        {!isMobile && (
          <button
            type="button"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((c) => !c)}
            className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        )}

        <div
          className={`flex items-center gap-2.5 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/50 ${
            !isMobile && collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
            {user?.name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          {(isMobile || !collapsed) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {user?.name || 'Student'}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user?.semester || user?.email}
              </p>
            </div>
          )}
          {(isMobile || !collapsed) && (
            <button
              type="button"
              onClick={isDemo ? () => window.location.assign('../') : handleLogout}
              title={isDemo ? 'Exit demo' : 'Log out'}
              aria-label={isDemo ? 'Exit demo' : 'Log out'}
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-200 hover:text-red-600 dark:hover:bg-slate-700 dark:hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <a
        href="#study-content"
        onClick={
          isDemo
            ? (event) => {
                event.preventDefault();
                document.getElementById('study-content')?.focus();
              }
            : undefined
        }
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-white focus:p-3 focus:text-brand-700"
      >
        Skip to study content
      </a>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200/80 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-950/70 lg:block ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative z-10 h-full w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
            >
              <SidebarContent isMobile />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setBellOpen(false);
                setMobileOpen(true);
              }}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
              ref={menuTrigger}
              aria-expanded={mobileOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
              {currentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {isRunning && (
              <Link
                to="/timer"
                className="inline-flex items-center gap-1.5 rounded-full border border-tealaccent-500/30 bg-tealaccent-50 px-3 py-1 font-mono text-xs font-medium text-tealaccent-600 transition hover:bg-tealaccent-100 dark:bg-teal-950/50 dark:text-teal-300"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-tealaccent-500" />
                {mode === 'focus' || mode === 'custom' ? 'Focus' : 'Break'}{' '}
                {formatTimerMini(remainingSeconds)}
              </Link>
            )}

            {/* Deadline reminders popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((o) => !o)}
                className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Deadline reminders"
                ref={bellTrigger}
                aria-expanded={bellOpen}
              >
                <Bell className="h-4 w-4" />
                {urgentDeadlines.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-red-500" />
                )}
              </button>

              {bellOpen && (
                <div className="card absolute right-0 top-11 z-40 w-80 max-w-[calc(100vw-6rem)] p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Upcoming Deadlines (7d)
                    </span>
                    <Link
                      to="/tracker"
                      onClick={() => setBellOpen(false)}
                      className="text-[11px] font-medium text-brand-600 hover:underline dark:text-brand-400"
                    >
                      View all
                    </Link>
                  </div>
                  {urgentDeadlines.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      {remindersEnabled
                        ? 'No urgent deadlines in the next 7 days.'
                        : 'Deadline reminders are off. Enable them in Settings.'}
                    </p>
                  ) : (
                    <ul className="max-h-64 space-y-1.5 overflow-y-auto">
                      {urgentDeadlines.map((item) => (
                        <li
                          key={`${item.kind}_${item.id}`}
                          className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-900 dark:text-white">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {item.subject} · {item.kind === 'exam' ? 'Exam' : 'Assignment'}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              item.daysRemaining < 0
                                ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                : item.daysRemaining <= 2
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                  : 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                            }`}
                          >
                            {getDaysRemainingLabel(item.daysRemaining)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleTheme}
              className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        <main
          id="study-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6"
        >
          {isDemo && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50 px-4 py-3 text-xs text-brand-800 dark:bg-slate-800 dark:text-brand-100">
              <span>
                <strong>Interactive demo</strong> · Sample data and edits stay in this browser.
                Avoid sensitive notes.
              </span>
              <button
                className="font-semibold underline"
                onClick={() => {
                  if (
                    !window.confirm('Reset the demo? Your changes on this browser will be cleared.')
                  )
                    return;
                  localStorage.removeItem('studysync.sample.v1');
                  localStorage.removeItem('studysync_timer_v2_' + user._id);
                  window.location.replace('./#/dashboard');
                  window.location.reload();
                }}
              >
                Reset demo
              </button>
            </div>
          )}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
