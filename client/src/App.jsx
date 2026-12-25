import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ui/ErrorBoundary.jsx';
import { ThemeProvider } from './context/ThemeProvider.jsx';
import { ToastProvider } from './context/ToastProvider.jsx';
import { AuthProvider } from './context/AuthProvider.jsx';
import { TimerProvider } from './context/TimerProvider.jsx';
import { GuestRoute, ProtectedRoute } from './routes/ProtectedRoute.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';

import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import SubjectsPage from './pages/SubjectsPage.jsx';
import SubjectDetailPage from './pages/SubjectDetailPage.jsx';
import BacklogsPage from './pages/BacklogsPage.jsx';
import SchedulerPage from './pages/SchedulerPage.jsx';
import TimerPage from './pages/TimerPage.jsx';
import TrackerPage from './pages/TrackerPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import NotesPage from './pages/NotesPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

const demo = import.meta.env.MODE === 'demo';
const Router = demo ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <Routes>
                <Route
                  path="/"
                  element={demo ? <Navigate to="/dashboard" replace /> : <LandingPage />}
                />

                {!demo && (
                  <Route element={<GuestRoute />}>
                    <Route element={<AuthLayout />}>
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                    </Route>
                  </Route>
                )}

                <Route element={<ProtectedRoute />}>
                  <Route
                    element={
                      <TimerProvider>
                        <AppLayout />
                      </TimerProvider>
                    }
                  >
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/subjects" element={<SubjectsPage />} />
                    <Route path="/subjects/:id" element={<SubjectDetailPage />} />
                    <Route path="/backlogs" element={<BacklogsPage />} />
                    <Route path="/scheduler" element={<SchedulerPage />} />
                    <Route path="/timer" element={<TimerPage />} />
                    <Route path="/tracker" element={<TrackerPage />} />
                    <Route path="/analytics" element={<AnalyticsPage />} />
                    <Route path="/notes" element={<NotesPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                <Route
                  path="*"
                  element={demo ? <Navigate to="/dashboard" replace /> : <NotFoundPage />}
                />
              </Routes>
            </Router>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
