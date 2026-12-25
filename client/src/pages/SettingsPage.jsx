import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Shield, Sliders, Trash2, User } from 'lucide-react';
import { authApi } from '../services/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError } from '../utils/formatters.js';

export default function SettingsPage() {
  const { user, preferences, updateProfile, updatePreferences, clearAuthLocal } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: '',
    university: '',
    semester: '',
    bio: '',
  });
  const [prefs, setPrefs] = useState({
    dailyGoalMinutes: 240,
    preferredStartHour: 9,
    preferredEndHour: 22,
    maxSessionMinutes: 90,
    breakMinutes: 15,
    theme: 'light',
    notifications: { deadlines: true, dailySummary: true, sound: true },
    pomodoro: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 },
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [deleteForm, setDeleteForm] = useState({
    password: '',
    confirmation: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        university: user.university || '',
        semester: user.semester || '',
        bio: user.bio || '',
      });
    }
  }, [user]);

  useEffect(() => {
    if (preferences) {
      setPrefs({
        dailyGoalMinutes: preferences.dailyGoalMinutes ?? 240,
        preferredStartHour: preferences.preferredStartHour ?? 9,
        preferredEndHour: preferences.preferredEndHour ?? 22,
        maxSessionMinutes: preferences.maxSessionMinutes ?? 90,
        breakMinutes: preferences.breakMinutes ?? 15,
        theme: preferences.theme || 'light',
        notifications: {
          deadlines: preferences.notifications?.deadlines ?? true,
          dailySummary: preferences.notifications?.dailySummary ?? true,
          sound: preferences.notifications?.sound ?? true,
        },
        pomodoro: {
          focusMinutes: preferences.pomodoro?.focusMinutes ?? 25,
          shortBreakMinutes: preferences.pomodoro?.shortBreakMinutes ?? 5,
          longBreakMinutes: preferences.pomodoro?.longBreakMinutes ?? 15,
        },
      });
    }
  }, [preferences]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profile);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await updatePreferences({
        dailyGoalMinutes: Number(prefs.dailyGoalMinutes),
        preferredStartHour: Number(prefs.preferredStartHour),
        preferredEndHour: Number(prefs.preferredEndHour),
        maxSessionMinutes: Number(prefs.maxSessionMinutes),
        breakMinutes: Number(prefs.breakMinutes),
        theme: prefs.theme,
        notifications: prefs.notifications,
        pomodoro: {
          focusMinutes: Number(prefs.pomodoro.focusMinutes),
          shortBreakMinutes: Number(prefs.pomodoro.shortBreakMinutes),
          longBreakMinutes: Number(prefs.pomodoro.longBreakMinutes),
        },
      });
      toast.success('Study preferences saved.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await authApi.changePassword(passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingPw(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deleteForm.confirmation !== 'DELETE') {
      toast.error('Type DELETE exactly to confirm account removal.');
      return;
    }
    setDeleting(true);
    try {
      await authApi.deleteAccount(deleteForm);
      clearAuthLocal();
      toast.info('Your account has been permanently deleted.');
      navigate('/register', { replace: true });
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {import.meta.env.MODE === 'demo'
            ? 'Adjust your study hours, appearance and reminders on this device.'
            : 'Manage your profile, study hours, appearance, notifications, and account security.'}
        </p>
      </div>

      {import.meta.env.MODE !== 'demo' && (
        <form onSubmit={handleSaveProfile} className="card space-y-4 p-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <User className="h-4 w-4 text-brand-600" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Student Profile
            </h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="label">
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" disabled value={user?.email || ''} className="input-field" />
            </div>
            <div>
              <label htmlFor="prof-uni" className="label">
                College / University
              </label>
              <input
                id="prof-uni"
                type="text"
                value={profile.university}
                onChange={(e) => setProfile((p) => ({ ...p, university: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="prof-sem" className="label">
                Semester
              </label>
              <input
                id="prof-sem"
                type="text"
                value={profile.semester}
                onChange={(e) => setProfile((p) => ({ ...p, semester: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label htmlFor="prof-bio" className="label">
              Bio
            </label>
            <textarea
              id="prof-bio"
              rows={2}
              value={profile.bio}
              onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingProfile} className="btn-primary">
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {/* Study & UI Preferences */}
      <form onSubmit={handleSavePrefs} className="card space-y-4 p-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <Sliders className="h-4 w-4 text-tealaccent-600" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Study Preferences &amp; Theme
          </h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="pref-goal" className="label">
              Daily study goal (min)
            </label>
            <input
              id="pref-goal"
              type="number"
              min="30"
              max="960"
              step="15"
              value={prefs.dailyGoalMinutes}
              onChange={(e) => setPrefs((p) => ({ ...p, dailyGoalMinutes: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pref-start" className="label">
              Preferred start hour
            </label>
            <input
              id="pref-start"
              type="number"
              min="0"
              max="23"
              value={prefs.preferredStartHour}
              onChange={(e) => setPrefs((p) => ({ ...p, preferredStartHour: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pref-end" className="label">
              Preferred end hour
            </label>
            <input
              id="pref-end"
              type="number"
              min="1"
              max="24"
              value={prefs.preferredEndHour}
              onChange={(e) => setPrefs((p) => ({ ...p, preferredEndHour: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pref-max" className="label">
              Max session chunk (min)
            </label>
            <input
              id="pref-max"
              type="number"
              min="25"
              max="180"
              value={prefs.maxSessionMinutes}
              onChange={(e) => setPrefs((p) => ({ ...p, maxSessionMinutes: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pref-break" className="label">
              Scheduler break gap (min)
            </label>
            <input
              id="pref-break"
              type="number"
              min="5"
              max="60"
              value={prefs.breakMinutes}
              onChange={(e) => setPrefs((p) => ({ ...p, breakMinutes: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="pref-theme" className="label">
              Appearance theme
            </label>
            <select
              id="pref-theme"
              value={prefs.theme}
              onChange={(e) => setPrefs((p) => ({ ...p, theme: e.target.value }))}
              className="input-field"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System default</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 pt-1 sm:grid-cols-3">
          {[
            ['deadlines', 'Deadline reminders'],
            ['dailySummary', 'Daily summary alerts'],
            ['sound', 'Timer completion sound'],
          ].map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300"
            >
              <input
                type="checkbox"
                checked={prefs.notifications[key]}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    notifications: {
                      ...p.notifications,
                      [key]: e.target.checked,
                    },
                  }))
                }
              />
              {label}
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingPrefs} className="btn-primary">
            <Save className="h-4 w-4" />
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {import.meta.env.MODE !== 'demo' && (
        <>
          <form onSubmit={handlePasswordChange} className="card space-y-4 p-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <Shield className="h-4 w-4 text-brand-600" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Change Password
              </h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pw-curr" className="label">
                  Current password
                </label>
                <input
                  id="pw-curr"
                  type="password"
                  required
                  value={passwords.currentPassword}
                  onChange={(e) =>
                    setPasswords((p) => ({
                      ...p,
                      currentPassword: e.target.value,
                    }))
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="pw-new" className="label">
                  New password
                </label>
                <input
                  id="pw-new"
                  type="password"
                  required
                  minLength={8}
                  placeholder="Min 8 chars, letters + numbers"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  className="input-field"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={savingPw} className="btn-secondary">
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>

          {/* Danger Zone */}
          <form
            onSubmit={handleDeleteAccount}
            className="rounded-xl border border-red-200 bg-red-50/40 p-5 dark:border-red-900/60 dark:bg-red-950/20"
          >
            <div className="mb-3 flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-300">
                Delete Account
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Permanently deletes your account and all subjects, topics, backlogs, study sessions,
              schedules, assignments, exams, and notes.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                type="password"
                required
                placeholder="Confirm password"
                value={deleteForm.password}
                onChange={(e) => setDeleteForm((d) => ({ ...d, password: e.target.value }))}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="Type DELETE to confirm"
                value={deleteForm.confirmation}
                onChange={(e) => setDeleteForm((d) => ({ ...d, confirmation: e.target.value }))}
                className="input-field font-mono"
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" disabled={deleting} className="btn-danger">
                {deleting ? 'Deleting...' : 'Permanently Delete Account'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
