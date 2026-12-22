const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function toDateKey(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toLocalDateKey(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey) {
  if (typeof dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    const [year, month, day] = dateKey.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  }
  const date = new Date(dateKey);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function addDays(dateInput, days) {
  const base = parseDateKey(dateInput);
  return new Date(base.getTime() + days * MS_PER_DAY);
}

export function diffDays(fromDate, toDate) {
  const start = parseDateKey(fromDate).getTime();
  const end = parseDateKey(toDate).getTime();
  return Math.round((end - start) / MS_PER_DAY);
}

export function startOfWeekMonday(dateInput = new Date()) {
  const d = parseDateKey(dateInput);
  const day = d.getUTCDay(); // 0=Sun, 1=Mon, ...
  const offset = day === 0 ? -6 : 1 - day;
  return addDays(d, offset);
}

export function startOfDay(dateInput = new Date()) {
  const d = new Date(dateInput);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(dateInput = new Date()) {
  const d = new Date(dateInput);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function formatMinutesHHMM(minutes) {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(minutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function parseTimeToMinutes(hhmm) {
  if (typeof hhmm !== 'string') return 0;
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}
