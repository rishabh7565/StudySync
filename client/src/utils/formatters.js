export const SUBJECT_COLORS = [
  '#4F46E5', // Indigo
  '#14B8A6', // Teal
  '#0EA5E9', // Sky
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#8B5CF6', // Violet
  '#22C55E', // Emerald
  '#EF4444', // Red
];

export const TASK_TYPE_OPTIONS = [
  { value: 'lecture', label: 'Pending Lecture' },
  { value: 'chapter', label: 'Chapter' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'revision', label: 'Revision' },
  { value: 'practical', label: 'Practical / Lab' },
];

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const DIFFICULTY_LABELS = {
  1: 'Easy',
  2: 'Moderate',
  3: 'Standard',
  4: 'Hard',
  5: 'Very Hard',
};

export function formatMinutes(minutes = 0) {
  const safe = Math.max(0, Math.round(Number(minutes) || 0));
  if (safe < 60) return `${safe}m`;
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

export function formatClockFromMinutes(totalMinutes = 0) {
  const clamped = Math.max(0, Math.min(1440, Math.round(totalMinutes)));
  const hh = Math.floor(clamped / 60) % 24;
  const mm = String(clamped % 60).padStart(2, '0');
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const displayHour = hh % 12 === 0 ? 12 : hh % 12;
  return `${displayHour}:${mm} ${suffix}`;
}

export function formatHHMM(totalMinutes = 0) {
  const clamped = Math.max(0, Math.min(1440, Math.round(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDateShort(input) {
  if (!input) return '—';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: d.getUTCFullYear() !== new Date().getUTCFullYear() ? 'numeric' : undefined,
  });
}

export function formatDateInput(input) {
  if (!input) return '';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function toDateKey(input = new Date()) {
  const d = input instanceof Date ? input : new Date(input);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getLocalDateKey(input = new Date()) {
  const d = input instanceof Date ? input : new Date(input);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMondayDateKey(input = new Date()) {
  const d = new Date(input);
  const day = d.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  return getLocalDateKey(d);
}

export function addDaysToKey(dateKey, days) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return toDateKey(dt);
}

export function formatRelativeTime(timestamp) {
  if (!timestamp) return '';
  const diffSec = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatDateShort(timestamp);
}

export function getDaysRemainingLabel(days) {
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days}d`;
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}
